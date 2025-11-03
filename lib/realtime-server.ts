import { Server as HTTPServer } from 'http'
import { WebSocketServer, WebSocket } from 'ws'
import { Client } from 'pg'
import { prisma } from './prisma'

interface RealtimeClient {
  ws: WebSocket
  userId: string
  subscriptions: Set<string>
}

interface SubscriptionMessage {
  event: 'subscribe' | 'unsubscribe'
  payload: {
    channel: string
    table?: string
    filter?: string
  }
}

interface ChangePayload {
  type: 'INSERT' | 'UPDATE' | 'DELETE'
  table: string
  schema: string
  old_record?: any
  record?: any
  columns?: any[]
}

export class RealtimeServer {
  private wss: WebSocketServer | null = null
  private clients: Map<string, RealtimeClient> = new Map()
  private pgClients: Map<string, Client> = new Map()
  private channelSubscribers: Map<string, Set<string>> = new Map()

  initialize(server: HTTPServer) {
    this.wss = new WebSocketServer({ 
      server,
      path: '/realtime'
    })

    this.wss.on('connection', (ws: WebSocket, req) => {
      this.handleConnection(ws, req)
    })

    console.log('✅ Realtime WebSocket server initialized')
  }

  private async handleConnection(ws: WebSocket, req: any) {
    const clientId = this.generateClientId()
    
    // 从查询参数或 header 获取认证信息
    const url = new URL(req.url!, `http://${req.headers.host}`)
    const apiKey = url.searchParams.get('apiKey') || req.headers['authorization']?.replace('Bearer ', '')
    
    if (!apiKey) {
      ws.close(1008, 'Unauthorized: API Key required')
      return
    }

    // 验证 API Key
    const user = await this.validateApiKey(apiKey)
    if (!user) {
      ws.close(1008, 'Unauthorized: Invalid API Key')
      return
    }

    const client: RealtimeClient = {
      ws,
      userId: user.id,
      subscriptions: new Set()
    }

    this.clients.set(clientId, client)

    // 发送连接成功消息
    this.sendMessage(ws, {
      event: 'system',
      payload: {
        status: 'connected',
        client_id: clientId
      }
    })

    ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString())
        await this.handleMessage(clientId, message)
      } catch (error) {
        console.error('Message handling error:', error)
        this.sendMessage(ws, {
          event: 'error',
          payload: { message: 'Invalid message format' }
        })
      }
    })

    ws.on('close', () => {
      this.handleDisconnect(clientId)
    })

    ws.on('error', (error) => {
      console.error('WebSocket error:', error)
      this.handleDisconnect(clientId)
    })
  }

  private async handleMessage(clientId: string, message: SubscriptionMessage) {
    const client = this.clients.get(clientId)
    if (!client) return

    switch (message.event) {
      case 'subscribe':
        await this.handleSubscribe(clientId, message.payload)
        break
      case 'unsubscribe':
        await this.handleUnsubscribe(clientId, message.payload)
        break
      default:
        this.sendMessage(client.ws, {
          event: 'error',
          payload: { message: 'Unknown event type' }
        })
    }
  }

  private async handleSubscribe(clientId: string, payload: any) {
    const client = this.clients.get(clientId)
    if (!client) return

    const { channel, table } = payload
    
    // 从频道名称提取数据库 ID
    const dbId = this.extractDatabaseId(channel)
    if (!dbId) {
      this.sendMessage(client.ws, {
        event: 'error',
        payload: { message: 'Invalid channel format. Use: db:DATABASE_ID:TABLE_NAME' }
      })
      return
    }

    // 检查用户是否有权限访问该数据库
    const hasAccess = await this.checkDatabaseAccess(client.userId, dbId)
    if (!hasAccess) {
      this.sendMessage(client.ws, {
        event: 'error',
        payload: { message: 'Access denied to database' }
      })
      return
    }

    // 设置 PostgreSQL LISTEN
    await this.setupPostgresListen(dbId, table)

    // 使用完整的频道名称作为 key
    const channelKey = channel
    client.subscriptions.add(channelKey)
    
    if (!this.channelSubscribers.has(channelKey)) {
      this.channelSubscribers.set(channelKey, new Set())
    }
    this.channelSubscribers.get(channelKey)!.add(clientId)

    console.log(`✅ Client ${clientId} subscribed to ${channelKey}`)

    this.sendMessage(client.ws, {
      event: 'subscribed',
      payload: { channel: channelKey }
    })
  }

  private async handleUnsubscribe(clientId: string, payload: any) {
    const client = this.clients.get(clientId)
    if (!client) return

    const { channel, table } = payload
    const channelKey = `${channel}:${table || '*'}`

    client.subscriptions.delete(channelKey)
    this.channelSubscribers.get(channelKey)?.delete(clientId)

    this.sendMessage(client.ws, {
      event: 'unsubscribed',
      payload: { channel: channelKey }
    })
  }

  private async setupPostgresListen(dbId: string, table?: string) {
    const key = `${dbId}:${table || '*'}`
    
    if (this.pgClients.has(key)) {
      console.log(`✅ Already listening to ${key}`)
      return // Already listening
    }

    console.log(`🔧 Setting up PostgreSQL LISTEN for ${key}`)

    const database = await prisma.database.findUnique({
      where: { id: dbId }
    })

    if (!database) {
      console.error(`❌ Database ${dbId} not found`)
      return
    }

    const pgClient = new Client({
      host: database.host,
      port: database.port,
      database: database.dbName,
      user: database.dbUsername,
      password: database.dbPassword
    })

    try {
      await pgClient.connect()
      console.log(`✅ Connected to database ${database.dbName}`)

      // 创建触发器函数（如果不存在）
      await pgClient.query(`
        CREATE OR REPLACE FUNCTION notify_change()
        RETURNS trigger AS $$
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
        $$ LANGUAGE plpgsql;
      `)
      console.log(`✅ Created notify_change function`)

      // 为指定表创建触发器
      if (table) {
        const triggerName = `realtime_${table}`
        
        // 先删除旧触发器
        await pgClient.query(`DROP TRIGGER IF EXISTS ${triggerName} ON "${table}"`)
        
        // 创建新触发器
        await pgClient.query(`
          CREATE TRIGGER ${triggerName}
          AFTER INSERT OR UPDATE OR DELETE ON "${table}"
          FOR EACH ROW EXECUTE FUNCTION notify_change();
        `)
        console.log(`✅ Created trigger ${triggerName} on table ${table}`)
      }

      // 监听通知
      await pgClient.query('LISTEN db_changes')
      console.log(`✅ Listening to db_changes channel`)

      pgClient.on('notification', (msg) => {
        console.log(`📨 Received notification:`, msg.channel, msg.payload?.substring(0, 100))
        if (msg.channel === 'db_changes' && msg.payload) {
          try {
            const change: ChangePayload = JSON.parse(msg.payload)
            console.log(`🔔 Parsed change:`, change.type, change.table)
            this.broadcastChange(dbId, change)
          } catch (error) {
            console.error('Failed to parse notification:', error)
          }
        }
      })

      pgClient.on('error', (error) => {
        console.error(`❌ PostgreSQL client error for ${key}:`, error)
      })

      this.pgClients.set(key, pgClient)
      console.log(`✅ PostgreSQL LISTEN setup complete for ${key}`)
    } catch (error) {
      console.error('Failed to setup PostgreSQL LISTEN:', error)
      try {
        await pgClient.end()
      } catch (e) {
        // Ignore
      }
    }
  }

  private broadcastChange(dbId: string, change: ChangePayload) {
    const channelKey = `db:${dbId}:${change.table}`
    const subscribers = this.channelSubscribers.get(channelKey)

    console.log(`📡 Broadcasting change to ${channelKey}, subscribers: ${subscribers?.size || 0}`)

    if (!subscribers || subscribers.size === 0) {
      console.log(`⚠️ No subscribers for ${channelKey}`)
      return
    }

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

    console.log(`🔔 Change event:`, message.payload)

    let sentCount = 0
    subscribers.forEach(clientId => {
      const client = this.clients.get(clientId)
      if (client && client.ws.readyState === WebSocket.OPEN) {
        this.sendMessage(client.ws, message)
        sentCount++
      }
    })

    console.log(`✅ Sent to ${sentCount} clients`)
  }

  private handleDisconnect(clientId: string) {
    const client = this.clients.get(clientId)
    if (!client) return

    // 清理订阅
    client.subscriptions.forEach(channel => {
      this.channelSubscribers.get(channel)?.delete(clientId)
    })

    this.clients.delete(clientId)
  }

  private async validateApiKey(apiKey: string) {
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

  private async checkDatabaseAccess(userId: string, dbId: string): Promise<boolean> {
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

  private extractDatabaseId(channel: string): string | null {
    const match = channel.match(/^db:([^:]+)/)
    return match ? match[1] : null
  }

  private generateClientId(): string {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private sendMessage(ws: WebSocket, message: any) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message))
    }
  }

  async cleanup() {
    // 关闭所有 WebSocket 连接
    this.clients.forEach(client => {
      client.ws.close()
    })

    // 关闭所有 PostgreSQL 连接
    for (const [key, pgClient] of this.pgClients.entries()) {
      try {
        await pgClient.end()
      } catch (error) {
        console.error(`Failed to close PG client ${key}:`, error)
      }
    }

    this.clients.clear()
    this.pgClients.clear()
    this.channelSubscribers.clear()
  }
}

export const realtimeServer = new RealtimeServer()
