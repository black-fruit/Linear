/**
 * Realtime Chat App 完整示例
 * 支持指定 roomId 的实时聊天应用
 * 
 * 使用方法:
 * 1. 创建 messages 表:
 *    CREATE TABLE messages (
 *      id SERIAL PRIMARY KEY,
 *      room_id VARCHAR(100) NOT NULL,
 *      user_id VARCHAR(100) NOT NULL,
 *      username VARCHAR(100) NOT NULL,
 *      content TEXT NOT NULL,
 *      created_at TIMESTAMP DEFAULT NOW()
 *    );
 * 
 * 2. 在你的 Next.js 应用中使用这个组件
 */

'use client'

import { useEffect, useState, useRef } from 'react'
import { createRealtimeClient, RealtimeClient, RealtimeChange } from '@/lib/realtime-client'
import { Button, TextInput, Flash } from '@primer/react'
import { PaperAirplaneIcon, PersonIcon } from '@primer/octicons-react'

interface Message {
  id: number
  room_id: string
  user_id: string
  username: string
  content: string
  created_at: string
}

interface ChatAppProps {
  apiKey: string
  databaseId: string
  roomId: string
  userId: string
  username: string
}

export default function RealtimeChatApp({ apiKey, databaseId, roomId, userId, username }: ChatAppProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  
  const clientRef = useRef<RealtimeClient | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // 自动滚动到底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // 初始化 Realtime 连接
  useEffect(() => {
    const setupRealtime = async () => {
      try {
        setLoading(true)
        
        // 1. 加载历史消息
        await loadHistoryMessages()
        
        // 2. 创建 Realtime 客户端
        const client = createRealtimeClient({ apiKey })
        clientRef.current = client
        
        // 3. 连接到服务器
        await client.connect()
        console.log('✅ Realtime 已连接')
        
        // 4. 订阅 messages 表
        const channel = client.channel(`db:${databaseId}:messages`)
        
        // 5. 监听新消息（INSERT）
        channel.on('INSERT', (change: RealtimeChange) => {
          const newMsg = change.new as Message
          
          // 只添加当前房间的消息
          if (newMsg.room_id === roomId) {
            setMessages(prev => {
              // 避免重复添加
              if (prev.some(m => m.id === newMsg.id)) {
                return prev
              }
              return [...prev, newMsg]
            })
          }
        })
        
        // 6. 监听消息更新（UPDATE）
        channel.on('UPDATE', (change: RealtimeChange) => {
          const updatedMsg = change.new as Message
          
          if (updatedMsg.room_id === roomId) {
            setMessages(prev => 
              prev.map(m => m.id === updatedMsg.id ? updatedMsg : m)
            )
          }
        })
        
        // 7. 监听消息删除（DELETE）
        channel.on('DELETE', (change: RealtimeChange) => {
          const deletedMsg = change.old as Message
          
          if (deletedMsg.room_id === roomId) {
            setMessages(prev => prev.filter(m => m.id !== deletedMsg.id))
          }
        })
        
        // 8. 开始订阅
        channel.subscribe(() => {
          setIsConnected(true)
          console.log('✅ 已订阅消息频道')
        })
        
      } catch (err: any) {
        console.error('Realtime 连接失败:', err)
        setError('连接失败: ' + err.message)
      } finally {
        setLoading(false)
      }
    }

    setupRealtime()

    // 清理函数
    return () => {
      if (clientRef.current) {
        clientRef.current.disconnect()
        console.log('🔌 Realtime 已断开')
      }
    }
  }, [apiKey, databaseId, roomId])

  // 加载历史消息
  const loadHistoryMessages = async () => {
    try {
      const response = await fetch(`/api/databases/${databaseId}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          query: `SELECT * FROM messages WHERE room_id = '${roomId}' ORDER BY created_at ASC LIMIT 100`
        })
      })

      if (response.ok) {
        const data = await response.json()
        setMessages(data.rows || [])
      }
    } catch (err) {
      console.error('加载历史消息失败:', err)
    }
  }

  // 发送消息
  const sendMessage = async () => {
    if (!newMessage.trim()) return

    try {
      const response = await fetch(`/api/databases/${databaseId}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          query: `INSERT INTO messages (room_id, user_id, username, content) VALUES ('${roomId}', '${userId}', '${username}', '${newMessage.replace(/'/g, "''")}')`
        })
      })

      if (response.ok) {
        setNewMessage('')
      } else {
        const data = await response.json()
        setError('发送失败: ' + data.error)
      }
    } catch (err: any) {
      setError('发送失败: ' + err.message)
    }
  }

  // 处理回车发送
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '600px',
      maxWidth: '800px',
      margin: '0 auto',
      border: '1px solid #d0d7de',
      borderRadius: '12px',
      overflow: 'hidden',
      backgroundColor: '#ffffff'
    }}>
      {/* 头部 */}
      <div style={{ 
        padding: '16px', 
        borderBottom: '1px solid #d0d7de',
        backgroundColor: '#f6f8fa'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
              聊天室: {roomId}
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#656d76' }}>
              {username} ({userId})
            </p>
          </div>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            fontSize: '12px'
          }}>
            <div style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              backgroundColor: isConnected ? '#1a7f37' : '#d1242f' 
            }} />
            {isConnected ? '已连接' : loading ? '连接中...' : '未连接'}
          </div>
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div style={{ padding: '12px' }}>
          <Flash variant="danger" onDismiss={() => setError('')}>
            {error}
          </Flash>
        </div>
      )}

      {/* 消息列表 */}
      <div style={{ 
        flex: 1, 
        overflowY: 'auto', 
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {messages.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            color: '#656d76', 
            padding: '40px',
            fontSize: '14px'
          }}>
            还没有消息，开始聊天吧！
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage = message.user_id === userId
            
            return (
              <div
                key={message.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isOwnMessage ? 'flex-end' : 'flex-start'
                }}
              >
                {/* 用户名和时间 */}
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px',
                  marginBottom: '4px',
                  fontSize: '12px',
                  color: '#656d76'
                }}>
                  {!isOwnMessage && <PersonIcon size={12} />}
                  <span style={{ fontWeight: '600' }}>
                    {isOwnMessage ? '我' : message.username}
                  </span>
                  <span>
                    {new Date(message.created_at).toLocaleTimeString('zh-CN', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                
                {/* 消息内容 */}
                <div style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  backgroundColor: isOwnMessage ? '#0969da' : '#f6f8fa',
                  color: isOwnMessage ? '#ffffff' : '#24292f',
                  maxWidth: '70%',
                  wordBreak: 'break-word',
                  fontSize: '14px',
                  lineHeight: '1.5'
                }}>
                  {message.content}
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入框 */}
      <div style={{ 
        padding: '16px', 
        borderTop: '1px solid #d0d7de',
        backgroundColor: '#f6f8fa'
      }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <TextInput
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="输入消息... (Enter 发送)"
            block
            disabled={!isConnected}
          />
          <Button
            variant="primary"
            leadingVisual={PaperAirplaneIcon}
            onClick={sendMessage}
            disabled={!isConnected || !newMessage.trim()}
          >
            发送
          </Button>
        </div>
      </div>
    </div>
  )
}

/**
 * 使用示例 1: 基础用法
 */
export function ChatExample1() {
  return (
    <RealtimeChatApp
      apiKey="YOUR_API_KEY"
      databaseId="YOUR_DATABASE_ID"
      roomId="general"
      userId="user_123"
      username="张三"
    />
  )
}

/**
 * 使用示例 2: 多房间聊天
 */
export function MultiRoomChat() {
  const [currentRoom, setCurrentRoom] = useState('general')
  const rooms = ['general', 'tech', 'random']

  return (
    <div>
      {/* 房间选择器 */}
      <div style={{ marginBottom: '16px', display: 'flex', gap: '8px' }}>
        {rooms.map(room => (
          <Button
            key={room}
            variant={currentRoom === room ? 'primary' : 'default'}
            onClick={() => setCurrentRoom(room)}
          >
            #{room}
          </Button>
        ))}
      </div>

      {/* 聊天组件 */}
      <RealtimeChatApp
        apiKey="YOUR_API_KEY"
        databaseId="YOUR_DATABASE_ID"
        roomId={currentRoom}
        userId="user_123"
        username="张三"
      />
    </div>
  )
}

/**
 * 使用示例 3: 带用户列表的聊天
 */
export function ChatWithUserList() {
  const [onlineUsers, setOnlineUsers] = useState<string[]>([])

  // 可以通过另一个 Realtime 订阅来跟踪在线用户
  // 这里简化处理

  return (
    <div style={{ display: 'flex', gap: '16px' }}>
      {/* 用户列表 */}
      <div style={{ 
        width: '200px', 
        border: '1px solid #d0d7de', 
        borderRadius: '12px',
        padding: '16px'
      }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '600' }}>
          在线用户
        </h3>
        <div style={{ fontSize: '12px', color: '#656d76' }}>
          {onlineUsers.length === 0 ? '暂无在线用户' : onlineUsers.join(', ')}
        </div>
      </div>

      {/* 聊天区域 */}
      <div style={{ flex: 1 }}>
        <RealtimeChatApp
          apiKey="YOUR_API_KEY"
          databaseId="YOUR_DATABASE_ID"
          roomId="general"
          userId="user_123"
          username="张三"
        />
      </div>
    </div>
  )
}
