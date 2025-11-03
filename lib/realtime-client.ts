/**
 * Realtime Client - 高仿 Supabase Realtime
 * 用于订阅数据库表的实时变更
 */

export type RealtimeChangeType = 'INSERT' | 'UPDATE' | 'DELETE' | '*'

export interface RealtimeChange {
  type: RealtimeChangeType
  table: string
  schema: string
  commit_timestamp: string
  old?: any
  new?: any
}

export interface RealtimeSubscription {
  unsubscribe: () => void
}

export interface ChannelOptions {
  table?: string
  filter?: string
  event?: RealtimeChangeType
}

export class RealtimeChannel {
  private channel: string
  private callbacks: Map<string, Set<(payload: RealtimeChange) => void>> = new Map()
  private client: RealtimeClient

  constructor(channel: string, client: RealtimeClient) {
    this.channel = channel
    this.client = client
  }

  /**
   * 订阅表的变更事件
   * @param event 事件类型: 'INSERT' | 'UPDATE' | 'DELETE' | '*'
   * @param callback 回调函数
   */
  on(
    event: RealtimeChangeType,
    callback: (payload: RealtimeChange) => void
  ): RealtimeChannel {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, new Set())
    }
    this.callbacks.get(event)!.add(callback)
    return this
  }

  /**
   * 订阅表的变更（简化版）
   */
  subscribe(callback?: (status: string) => void): RealtimeSubscription {
    this.client.subscribe(this.channel, this)
    
    if (callback) {
      callback('SUBSCRIBED')
    }

    return {
      unsubscribe: () => this.unsubscribe()
    }
  }

  /**
   * 取消订阅
   */
  unsubscribe() {
    this.client.unsubscribe(this.channel)
    this.callbacks.clear()
  }

  /**
   * 触发回调
   */
  trigger(change: RealtimeChange) {
    // 触发特定事件的回调
    const eventCallbacks = this.callbacks.get(change.type)
    if (eventCallbacks) {
      eventCallbacks.forEach(callback => callback(change))
    }

    // 触发通配符回调
    const wildcardCallbacks = this.callbacks.get('*')
    if (wildcardCallbacks) {
      wildcardCallbacks.forEach(callback => callback(change))
    }
  }
}

export interface RealtimeClientOptions {
  apiKey: string
  wsUrl?: string
}

export class RealtimeClient {
  private ws: WebSocket | null = null
  private apiKey: string
  private wsUrl: string
  private channels: Map<string, RealtimeChannel> = new Map()
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 1000
  private heartbeatInterval: NodeJS.Timeout | null = null

  constructor(options: RealtimeClientOptions) {
    this.apiKey = options.apiKey
    this.wsUrl = options.wsUrl || this.getDefaultWsUrl()
  }

  private getDefaultWsUrl(): string {
    if (typeof window !== 'undefined') {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      return `${protocol}//${window.location.host}/realtime`
    }
    return 'ws://localhost:3000/realtime'
  }

  /**
   * 连接到 Realtime 服务器
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const url = `${this.wsUrl}?apiKey=${this.apiKey}`
        this.ws = new WebSocket(url)

        this.ws.onopen = () => {
          console.log('✅ Realtime connected')
          this.reconnectAttempts = 0
          this.startHeartbeat()
          resolve()
        }

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data)
        }

        this.ws.onerror = (error) => {
          console.error('❌ Realtime error:', error)
          reject(error)
        }

        this.ws.onclose = () => {
          console.log('🔌 Realtime disconnected')
          this.stopHeartbeat()
          this.attemptReconnect()
        }
      } catch (error) {
        reject(error)
      }
    })
  }

  /**
   * 断开连接
   */
  disconnect() {
    this.stopHeartbeat()
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.channels.clear()
  }

  /**
   * 创建频道
   * @param channelName 频道名称，格式: 'db:DATABASE_ID:TABLE_NAME'
   */
  channel(channelName: string): RealtimeChannel {
    if (!this.channels.has(channelName)) {
      this.channels.set(channelName, new RealtimeChannel(channelName, this))
    }
    return this.channels.get(channelName)!
  }

  /**
   * 订阅频道
   */
  subscribe(channelName: string, channel: RealtimeChannel) {
    const [, dbId, table] = channelName.split(':')
    
    console.log('📤 Sending subscribe message:', channelName, table)
    
    const message = {
      event: 'subscribe',
      payload: {
        channel: channelName,
        table: table
      }
    }
    
    console.log('📤 Subscribe message:', JSON.stringify(message))
    this.send(message)
  }

  /**
   * 取消订阅频道
   */
  unsubscribe(channelName: string) {
    const [, dbId, table] = channelName.split(':')
    
    this.send({
      event: 'unsubscribe',
      payload: {
        channel: channelName,
        table: table
      }
    })

    this.channels.delete(channelName)
  }

  /**
   * 发送消息
   */
  private send(message: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const messageStr = JSON.stringify(message)
      console.log('📤 Sending to server:', messageStr)
      this.ws.send(messageStr)
    } else {
      console.warn('⚠️ WebSocket is not connected, readyState:', this.ws?.readyState)
    }
  }

  /**
   * 处理接收到的消息
   */
  private handleMessage(data: string) {
    try {
      const message = JSON.parse(data)

      switch (message.event) {
        case 'system':
          console.log('System message:', message.payload)
          break

        case 'subscribed':
          console.log('✅ Subscribed to:', message.payload.channel)
          break

        case 'unsubscribed':
          console.log('❌ Unsubscribed from:', message.payload.channel)
          break

        case 'change':
          this.handleChange(message.payload)
          break

        case 'error':
          console.error('Realtime error:', message.payload)
          break

        default:
          console.log('Unknown message:', message)
      }
    } catch (error) {
      console.error('Failed to parse message:', error)
    }
  }

  /**
   * 处理数据变更
   */
  private handleChange(change: RealtimeChange) {
    console.log('🔔 Handling change:', change.type, change.table)
    
    // 尝试匹配所有可能的频道格式
    this.channels.forEach((channel, channelName) => {
      // 检查频道是否匹配这个变更
      if (channelName.includes(change.table)) {
        console.log('✅ Triggering channel:', channelName)
        channel.trigger(change)
      }
    })
  }

  /**
   * 尝试重新连接
   */
  private attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached')
      return
    }

    this.reconnectAttempts++
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)

    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`)

    setTimeout(() => {
      this.connect().catch(error => {
        console.error('Reconnect failed:', error)
      })
    }, delay)
  }

  /**
   * 启动心跳
   */
  private startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.send({ event: 'heartbeat' })
      }
    }, 30000) // 每30秒发送一次心跳
  }

  /**
   * 停止心跳
   */
  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }
  }

  /**
   * 获取连接状态
   */
  get isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN
  }
}

/**
 * 创建 Realtime 客户端
 */
export function createRealtimeClient(options: RealtimeClientOptions): RealtimeClient {
  return new RealtimeClient(options)
}
