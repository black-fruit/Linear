const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { WebSocketServer } = require('ws')
const { PrismaClient } = require('@prisma/client')
const { Client: PgClient } = require('pg')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = parseInt(process.env.PORT || '3000', 10)

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

const prisma = new PrismaClient()

// Realtime 服务器状态
const clients = new Map()
const pgClients = new Map()
const channelSubscribers = new Map()

function generateClientId() {
    return 'client_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11)
}

async function validateApiKey(apiKey) {
    try {
        const user = await prisma.user.findUnique({
            where: { apiKey },
            select: { id: true, role: true }
        })
        return user
    } catch (error) {
        return null
    }
}

async function checkDatabaseAccess(userId, dbId) {
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true }
        })

        if (user?.role === 'SUPER_ADMIN') {
            return true
        }

        const database = await prisma.database.findFirst({
            where: {
                id: dbId,
                userId: userId
            }
        })

        return !!database
    } catch (error) {
        return false
    }
}

function sendMessage(ws, message) {
    if (ws.readyState === 1) { // OPEN
        ws.send(JSON.stringify(message))
    }
}

async function setupPostgresListen(dbId, table) {
    const key = dbId + ':' + table

    if (pgClients.has(key)) {
        console.log('✅ Already listening to ' + key)
        return
    }

    console.log('🔧 Setting up PostgreSQL LISTEN for ' + key)

    const database = await prisma.database.findUnique({
        where: { id: dbId }
    })

    if (!database) {
        console.error('❌ Database ' + dbId + ' not found')
        return
    }

    const pgClient = new PgClient({
        host: database.host,
        port: database.port,
        database: database.dbName,
        user: database.dbUsername,
        password: database.dbPassword
    })

    try {
        await pgClient.connect()
        console.log('✅ Connected to database ' + database.dbName)

        // 创建触发器函数 - 使用 $BODY$ 避免格式化问题
        const createFunctionSQL = `
            CREATE OR REPLACE FUNCTION notify_change()
            RETURNS trigger AS $BODY$
            DECLARE
                payload json;
            BEGIN
                IF TG_OP = 'DELETE' THEN
                    payload = json_build_object(
                        'type', TG_OP,
                        'table', TG_TABLE_NAME,
                        'schema', TG_TABLE_SCHEMA,
                        'old_record', row_to_json(OLD)
                    );
                ELSE
                    payload = json_build_object(
                        'type', TG_OP,
                        'table', TG_TABLE_NAME,
                        'schema', TG_TABLE_SCHEMA,
                        'record', row_to_json(NEW),
                        'old_record', CASE WHEN TG_OP = 'UPDATE' THEN row_to_json(OLD) ELSE NULL END
                    );
                END IF;
                
                PERFORM pg_notify('db_changes', payload::text);
                RETURN COALESCE(NEW, OLD);
            END;
            $BODY$ LANGUAGE plpgsql;
        `
        
        await pgClient.query(createFunctionSQL)
        console.log('✅ Created notify_change function')

        // 创建触发器
        const triggerName = 'realtime_' + table
        await pgClient.query('DROP TRIGGER IF EXISTS ' + triggerName + ' ON "' + table + '"')
        await pgClient.query(
            'CREATE TRIGGER ' + triggerName + ' ' +
            'AFTER INSERT OR UPDATE OR DELETE ON "' + table + '" ' +
            'FOR EACH ROW EXECUTE FUNCTION notify_change();'
        )
        console.log('✅ Created trigger ' + triggerName + ' on table ' + table)

        // 监听通知
        await pgClient.query('LISTEN db_changes')
        console.log('✅ Listening to db_changes channel')

        pgClient.on('notification', function(msg) {
            console.log('📨 Received notification on channel: ' + msg.channel)
            if (msg.channel === 'db_changes' && msg.payload) {
                try {
                    const change = JSON.parse(msg.payload)
                    console.log('🔔 Change event: ' + change.type + ' ' + change.table)

                    const channelKey = 'db:' + dbId + ':' + change.table
                    console.log('📡 Looking for subscribers on: ' + channelKey)
                    const subscribers = channelSubscribers.get(channelKey)
                    console.log('👥 Found ' + (subscribers ? subscribers.size : 0) + ' subscribers')

                    if (subscribers && subscribers.size > 0) {
                        const message = {
                            event: 'change',
                            payload: {
                                type: change.type,
                                table: change.table,
                                schema: change.schema,
                                commit_timestamp: new Date().toISOString(),
                                old: change.old_record,
                                new: change.record
                            }
                        }

                        let sentCount = 0
                        subscribers.forEach(function(clientId) {
                            const client = clients.get(clientId)
                            if (client && client.ws.readyState === 1) {
                                sendMessage(client.ws, message)
                                sentCount++
                            }
                        })
                        console.log('✅ Sent to ' + sentCount + ' clients')
                    } else {
                        console.log('⚠️ No subscribers for ' + channelKey)
                    }
                } catch (error) {
                    console.error('Failed to parse notification:', error)
                }
            }
        })

        pgClient.on('error', function(err) {
            console.error('❌ PostgreSQL client error for ' + key + ':', err)
        })

        pgClients.set(key, pgClient)
        console.log('✅ Setup complete for ' + key)
    } catch (error) {
        console.error('Failed to setup PostgreSQL LISTEN:', error)
        console.error('Error details:', error.message)
        try {
            await pgClient.end()
        } catch (e) {
            // Ignore
        }
    }
}

app.prepare().then(function() {
    const server = createServer(async function(req, res) {
        try {
            const parsedUrl = parse(req.url, true)
            await handle(req, res, parsedUrl)
        } catch (err) {
            console.error('Error occurred handling', req.url, err)
            res.statusCode = 500
            res.end('internal server error')
        }
    })

    // 初始化 WebSocket 服务器
    const wss = new WebSocketServer({
        server,
        path: '/realtime'
    })

    wss.on('connection', async function(ws, req) {
        const clientId = generateClientId()

        // 获取 API Key
        const url = new URL(req.url, 'http://' + req.headers.host)
        const apiKey = url.searchParams.get('apiKey')

        if (!apiKey) {
            ws.close(1008, 'Unauthorized: API Key required')
            return
        }

        // 验证 API Key
        const user = await validateApiKey(apiKey)
        if (!user) {
            ws.close(1008, 'Unauthorized: Invalid API Key')
            return
        }

        const client = {
            ws,
            userId: user.id,
            subscriptions: new Set()
        }

        clients.set(clientId, client)
        console.log('✅ Client ' + clientId + ' connected')

        sendMessage(ws, {
            event: 'system',
            payload: {
                status: 'connected',
                client_id: clientId
            }
        })

        ws.on('message', async function(data) {
            try {
                const message = JSON.parse(data.toString())

                if (message.event === 'subscribe') {
                    const channel = message.payload.channel
                    const table = message.payload.table

                    console.log('📥 Subscribe request: ' + channel)

                    // 提取数据库 ID
                    const match = channel.match(/^db:([^:]+)/)
                    const dbId = match ? match[1] : null

                    if (!dbId) {
                        sendMessage(ws, {
                            event: 'error',
                            payload: { message: 'Invalid channel format' }
                        })
                        return
                    }

                    // 检查权限
                    const hasAccess = await checkDatabaseAccess(user.id, dbId)
                    if (!hasAccess) {
                        sendMessage(ws, {
                            event: 'error',
                            payload: { message: 'Access denied' }
                        })
                        return
                    }

                    // 设置 PostgreSQL LISTEN
                    await setupPostgresListen(dbId, table)

                    // 添加订阅
                    client.subscriptions.add(channel)
                    if (!channelSubscribers.has(channel)) {
                        channelSubscribers.set(channel, new Set())
                    }
                    channelSubscribers.get(channel).add(clientId)

                    console.log('✅ Client ' + clientId + ' subscribed to ' + channel)
                    console.log('📊 Total subscribers for ' + channel + ': ' + channelSubscribers.get(channel).size)

                    sendMessage(ws, {
                        event: 'subscribed',
                        payload: { channel }
                    })
                }
            } catch (error) {
                console.error('Message handling error:', error)
                sendMessage(ws, {
                    event: 'error',
                    payload: { message: 'Invalid message format' }
                })
            }
        })

        ws.on('close', function() {
            console.log('🔌 Client ' + clientId + ' disconnected')
            client.subscriptions.forEach(function(channel) {
                const subs = channelSubscribers.get(channel)
                if (subs) {
                    subs.delete(clientId)
                }
            })
            clients.delete(clientId)
        })

        ws.on('error', function(error) {
            console.error('WebSocket error:', error)
        })
    })

    console.log('✅ Realtime WebSocket server initialized')

    server.listen(port, function() {
        console.log('> Ready on http://' + hostname + ':' + port)
    })

    // 优雅关闭
    process.on('SIGTERM', async function() {
        console.log('SIGTERM signal received: closing servers')

        // 关闭所有 WebSocket 连接
        clients.forEach(function(client) {
            client.ws.close()
        })

        // 关闭所有 PostgreSQL 连接
        for (const [key, pgClient] of pgClients.entries()) {
            try {
                await pgClient.end()
            } catch (error) {
                console.error('Failed to close PG client ' + key + ':', error)
            }
        }

        await prisma.$disconnect()

        server.close(function() {
            console.log('HTTP server closed')
            process.exit(0)
        })
    })
})
