/**
 * Realtime Node.js 客户端示例
 * 
 * 使用方法:
 * node examples/realtime-node-client.js YOUR_API_KEY DATABASE_ID TABLE_NAME
 */

const WebSocket = require('ws')

class RealtimeClient {
  constructor(apiKey, wsUrl = 'ws://localhost:3000/realtime') {
    this.apiKey = apiKey
    this.wsUrl = wsUrl
    this.ws = null
    this.subscriptions = new Map()
  }

  connect() {
    return new Promise((resolve, reject) => {
      const url = `${this.wsUrl}?apiKey=${this.apiKey}`
      this.ws = new WebSocket(url)

      this.ws.on('open', () => {
        console.log('✅ 已连接到 Realtime 服务器')
        resolve()
      })

      this.ws.on('message', (data) => {
        this.handleMessage(data.toString())
      })

      this.ws.on('error', (error) => {
        console.error('❌ WebSocket 错误:', error)
        reject(error)
      })

      this.ws.on('close', () => {
        console.log('🔌 连接已断开')
      })
    })
  }

  subscribe(channel, table, callback) {
    const message = {
      event: 'subscribe',
      payload: {
        channel,
        table
      }
    }

    this.ws.send(JSON.stringify(message))
    this.subscriptions.set(channel, callback)
  }

  handleMessage(data) {
    try {
      const message = JSON.parse(data)

      switch (message.event) {
        case 'system':
          console.log('📡 系统消息:', message.payload)
          break

        case 'subscribed':
          console.log('✅ 订阅成功:', message.payload.channel)
          break

        case 'change':
          console.log('\n🔔 收到变更事件:')
          console.log('  类型:', message.payload.type)
          console.log('  表名:', message.payload.table)
          console.log('  时间:', message.payload.commit_timestamp)
          
          if (message.payload.new) {
            console.log('  新数据:', JSON.stringify(message.payload.new, null, 2))
          }
          
          if (message.payload.old) {
            console.log('  旧数据:', JSON.stringify(message.payload.old, null, 2))
          }
          
          // 调用回调函数
          const callback = this.subscriptions.get(`db:${message.payload.schema}:${message.payload.table}`)
          if (callback) {
            callback(message.payload)
          }
          break

        case 'error':
          console.error('❌ 错误:', message.payload)
          break

        default:
          console.log('📨 未知消息:', message)
      }
    } catch (error) {
      console.error('解析消息失败:', error)
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
    }
  }
}

// 主函数
async function main() {
  const args = process.argv.slice(2)
  
  if (args.length < 3) {
    console.log('使用方法: node realtime-node-client.js API_KEY DATABASE_ID TABLE_NAME')
    console.log('示例: node realtime-node-client.js sk_xxx123 clx123abc users')
    process.exit(1)
  }

  const [apiKey, databaseId, tableName] = args

  console.log('🚀 启动 Realtime 客户端')
  console.log('数据库 ID:', databaseId)
  console.log('表名:', tableName)
  console.log('')

  const client = new RealtimeClient(apiKey)

  try {
    await client.connect()

    const channel = `db:${databaseId}:${tableName}`
    console.log('📡 订阅频道:', channel)
    console.log('')

    client.subscribe(channel, tableName, (change) => {
      // 自定义处理逻辑
      console.log('\n💡 处理变更:', change.type)
    })

    console.log('✅ 正在监听变更事件...')
    console.log('按 Ctrl+C 退出')
    console.log('')

    // 保持进程运行
    process.on('SIGINT', () => {
      console.log('\n\n👋 正在断开连接...')
      client.disconnect()
      process.exit(0)
    })

  } catch (error) {
    console.error('连接失败:', error)
    process.exit(1)
  }
}

main()
