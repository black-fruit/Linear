'use client'

import { useEffect, useState } from 'react'
import { Flash } from '@primer/react'
import { BookIcon, CodeIcon } from '@primer/octicons-react'

interface ApiEndpoint {
  method: string
  path: string
  description: string
  auth?: string
  role?: string
  body?: Record<string, string>
  response?: any
}

interface ApiSection {
  title: string
  endpoints: ApiEndpoint[]
}

interface ApiDocs {
  title: string
  version: string
  description: string
  baseUrl: string
  endpoints: Record<string, ApiSection>
  authentication: {
    type: string
    description: string
  }
  roles: Record<string, string>
  connectionString: {
    format: string
    example: string
  }
}

export default function ApiDocsPage() {
  const [docs, setDocs] = useState<ApiDocs | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/docs')
      .then(res => res.json())
      .then(data => {
        setDocs(data)
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '400px',
        padding: '32px'
      }}>
        加载中...
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: '32px' }}>
        <Flash variant="danger">
          加载 API 文档失败: {error}
        </Flash>
      </div>
    )
  }

  if (!docs) return null

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return '#0969da'
      case 'POST': return '#1a7f37'
      case 'PATCH': return '#bf8700'
      case 'DELETE': return '#cf222e'
      default: return '#656d76'
    }
  }

  return (
    <div style={{ padding: '32px', maxWidth: '1400px' }}>
      {/* 标题 */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
          <BookIcon size={32} />
          <h1 style={{ fontSize: '32px', fontWeight: '600', margin: 0, marginLeft: '12px' }}>
            {docs.title}
          </h1>
        </div>
        <p style={{ color: '#656d76', marginTop: '8px', marginBottom: '4px' }}>
          {docs.description} - 版本 {docs.version}
        </p>
        <p style={{ color: '#656d76', marginTop: '4px', marginBottom: 0 }}>
          Base URL: <code style={{
            backgroundColor: '#f6f8fa',
            padding: '2px 6px',
            borderRadius: '4px',
            fontSize: '14px'
          }}>{docs.baseUrl}</code>
        </p>
      </div>

      {/* 认证说明 */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <h2 style={{ fontSize: '20px', fontWeight: '600', marginTop: 0, marginBottom: '16px' }}>
          认证方式
        </h2>
        <p style={{ marginBottom: '8px' }}>
          <strong>类型:</strong> {docs.authentication.type}
        </p>
        <p style={{ marginBottom: 0, color: '#656d76' }}>
          {docs.authentication.description}
        </p>
      </div>

      {/* 角色说明 */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <h2 style={{ fontSize: '20px', fontWeight: '600', marginTop: 0, marginBottom: '16px' }}>
          用户角色
        </h2>
        {Object.entries(docs.roles).map(([role, description]) => (
          <p key={role} style={{ marginBottom: '8px' }}>
            <code style={{
              backgroundColor: '#f6f8fa',
              padding: '2px 6px',
              borderRadius: '4px',
              fontSize: '14px',
              fontWeight: '600'
            }}>{role}</code>: {description}
          </p>
        ))}
      </div>

      {/* API 端点 */}
      {Object.entries(docs.endpoints).map(([key, section]) => (
        <div key={key} style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: '600', marginBottom: '16px' }}>
            {section.title}
          </h2>

          {section.endpoints.map((endpoint, index) => (
            <div
              key={index}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                padding: '24px',
                marginBottom: '16px',
                border: '1px solid #d0d7de',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
              }}
            >
              {/* 方法和路径 */}
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  backgroundColor: getMethodColor(endpoint.method),
                  color: 'white',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  fontFamily: 'monospace'
                }}>
                  {endpoint.method}
                </span>
                <code style={{
                  marginLeft: '12px',
                  fontSize: '14px',
                  fontFamily: 'monospace',
                  color: '#24292f'
                }}>
                  {endpoint.path}
                </code>
              </div>

              {/* 描述 */}
              <p style={{ marginBottom: '12px', color: '#656d76' }}>
                {endpoint.description}
              </p>

              {/* 认证要求 */}
              {endpoint.auth && (
                <div style={{ marginBottom: '12px' }}>
                  <span style={{ fontSize: '12px', color: '#9a6700' }}>
                    🔒 需要认证
                  </span>
                  {endpoint.role && (
                    <span style={{ fontSize: '12px', color: '#cf222e', marginLeft: '12px' }}>
                      👤 需要角色: {endpoint.role}
                    </span>
                  )}
                </div>
              )}

              {/* 请求体 */}
              {endpoint.body && (
                <div style={{ marginBottom: '16px' }}>
                  <p style={{ fontWeight: '600', marginBottom: '8px' }}>
                    请求体:
                  </p>
                  <pre style={{
                    padding: '16px',
                    backgroundColor: '#f6f8fa',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    overflow: 'auto',
                    margin: 0
                  }}>
                    {JSON.stringify(endpoint.body, null, 2)}
                  </pre>
                </div>
              )}

              {/* 响应 */}
              {endpoint.response && (
                <div>
                  <p style={{ fontWeight: '600', marginBottom: '8px' }}>
                    响应:
                  </p>
                  <pre style={{
                    padding: '16px',
                    backgroundColor: '#f6f8fa',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    overflow: 'auto',
                    margin: 0
                  }}>
                    {JSON.stringify(endpoint.response, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}

      {/* 连接字符串格式 */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
          <CodeIcon size={20} />
          <h2 style={{ fontSize: '20px', fontWeight: '600', margin: 0, marginLeft: '8px' }}>
            数据库连接字符串格式
          </h2>
        </div>
        <p style={{ fontWeight: '600', marginBottom: '8px' }}>
          格式:
        </p>
        <code style={{
          display: 'block',
          padding: '16px',
          backgroundColor: '#f6f8fa',
          borderRadius: '6px',
          fontSize: '12px',
          fontFamily: 'monospace',
          marginBottom: '16px'
        }}>
          {docs.connectionString.format}
        </code>
        <p style={{ fontWeight: '600', marginBottom: '8px' }}>
          示例:
        </p>
        <code style={{
          display: 'block',
          padding: '16px',
          backgroundColor: '#f6f8fa',
          borderRadius: '6px',
          fontSize: '12px',
          fontFamily: 'monospace'
        }}>
          {docs.connectionString.example}
        </code>
      </div>

      {/* Realtime 详细文档 */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <h2 style={{ fontSize: '24px', fontWeight: '600', marginBottom: '16px' }}>
          Realtime 实时订阅详细文档
        </h2>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>快速开始</h3>
          <pre style={{
            padding: '16px',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'monospace',
            overflow: 'auto'
          }}>
            {`import { createRealtimeClient } from '@/lib/realtime-client'

// 1. 创建客户端
const client = createRealtimeClient({
  apiKey: 'YOUR_API_KEY'
})

// 2. 连接到服务器
await client.connect()

// 3. 订阅表的变更
const channel = client.channel('db:DATABASE_ID:TABLE_NAME')

// 4. 监听事件
channel.on('INSERT', (change) => {
  console.log('新增记录:', change.new)
})

channel.on('UPDATE', (change) => {
  console.log('更新记录:', change.old, '->', change.new)
})

channel.on('DELETE', (change) => {
  console.log('删除记录:', change.old)
})

// 5. 开始订阅
channel.subscribe()`}
          </pre>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>事件类型</h3>
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>INSERT - 插入事件</h4>
            <p style={{ color: '#656d76', marginBottom: '8px' }}>当向表中插入新记录时触发</p>
            <pre style={{
              padding: '16px',
              backgroundColor: '#f6f8fa',
              borderRadius: '6px',
              fontSize: '12px',
              fontFamily: 'monospace',
              overflow: 'auto'
            }}>
              {`{
  type: 'INSERT',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  new: {
    id: 1,
    name: '张三',
    email: 'zhang@example.com'
  },
  old: null
}`}
            </pre>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>UPDATE - 更新事件</h4>
            <p style={{ color: '#656d76', marginBottom: '8px' }}>当更新表中的记录时触发</p>
            <pre style={{
              padding: '16px',
              backgroundColor: '#f6f8fa',
              borderRadius: '6px',
              fontSize: '12px',
              fontFamily: 'monospace',
              overflow: 'auto'
            }}>
              {`{
  type: 'UPDATE',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  old: { id: 1, name: '张三', email: 'old@example.com' },
  new: { id: 1, name: '张三', email: 'new@example.com' }
}`}
            </pre>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>DELETE - 删除事件</h4>
            <p style={{ color: '#656d76', marginBottom: '8px' }}>当从表中删除记录时触发</p>
            <pre style={{
              padding: '16px',
              backgroundColor: '#f6f8fa',
              borderRadius: '6px',
              fontSize: '12px',
              fontFamily: 'monospace',
              overflow: 'auto'
            }}>
              {`{
  type: 'DELETE',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  old: { id: 1, name: '张三', email: 'zhang@example.com' },
  new: null
}`}
            </pre>
          </div>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>客户端过滤</h3>
          <p style={{ color: '#656d76', marginBottom: '12px' }}>在客户端实现数据过滤逻辑：</p>
          <pre style={{
            padding: '16px',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'monospace',
            overflow: 'auto'
          }}>
            {`// 基于字段值过滤
channel.on('INSERT', (change) => {
  if (change.new.status === 'active') {
    console.log('新的活跃用户:', change.new)
  }
})

// 基于多个条件过滤
channel.on('UPDATE', (change) => {
  if (change.new.age >= 18 && change.new.country === 'CN') {
    console.log('符合条件的更新:', change.new)
  }
})

// 只关注特定字段的变更
channel.on('UPDATE', (change) => {
  if (change.old.email !== change.new.email) {
    console.log('邮箱已更改:', {
      old: change.old.email,
      new: change.new.email
    })
  }
})`}
          </pre>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>React 组件示例</h3>
          <pre style={{
            padding: '16px',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'monospace',
            overflow: 'auto'
          }}>
            {`import { useEffect, useState } from 'react'
import { createRealtimeClient } from '@/lib/realtime-client'

export default function RealtimeDemo() {
  const [messages, setMessages] = useState([])

  useEffect(() => {
    const client = createRealtimeClient({ apiKey: 'YOUR_API_KEY' })
    
    const setup = async () => {
      await client.connect()
      
      const channel = client.channel('db:DATABASE_ID:messages')
      
      channel.on('INSERT', (change) => {
        setMessages(prev => [...prev, change.new])
      })
      
      channel.subscribe()
    }
    
    setup()
    
    return () => {
      client.disconnect()
    }
  }, [])

  return (
    <div>
      {messages.map(msg => (
        <div key={msg.id}>{msg.content}</div>
      ))}
    </div>
  )
}`}
          </pre>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>性能优化</h3>
          <pre style={{
            padding: '16px',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'monospace',
            overflow: 'auto'
          }}>
            {`// 防抖处理
function debounce(func, wait) {
  let timeout
  return (...args) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

const debouncedHandler = debounce((change) => {
  updateUI(change)
}, 300)

channel.on('*', debouncedHandler)

// 批量处理
const queue = []
channel.on('*', (change) => {
  queue.push(change)
  if (queue.length >= 10) {
    processBatch(queue)
    queue.length = 0
  }
})`}
          </pre>
        </div>

        <div style={{
          padding: '16px',
          backgroundColor: '#ddf4ff',
          borderRadius: '6px',
          border: '1px solid #54aeff'
        }}>
          <p style={{ margin: 0, fontSize: '14px' }}>
            <strong>💡 提示：</strong> 访问 <code>/dashboard/realtime-test</code> 页面进行可视化测试
          </p>
        </div>
      </div>

      {/* Realtime Chat 完整示例 */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <h2 style={{ fontSize: '24px', fontWeight: '600', marginBottom: '16px' }}>
          💬 Realtime Chat 完整示例（支持指定 Room ID）
        </h2>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>步骤 1: 创建数据库表</h3>
          <pre style={{
            padding: '16px',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'monospace',
            overflow: 'auto'
          }}>
            {`CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(100) NOT NULL,
  user_id VARCHAR(100) NOT NULL,
  username VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 创建索引提高性能
CREATE INDEX idx_messages_room_id ON messages(room_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);`}
          </pre>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>步骤 2: React 组件实现</h3>
          <pre style={{
            padding: '16px',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'monospace',
            overflow: 'auto',
            maxHeight: '500px'
          }}>
            {`'use client'

import { useEffect, useState, useRef } from 'react'
import { createRealtimeClient } from '@/lib/realtime-client'

export default function ChatApp({ apiKey, databaseId, roomId, userId, username }) {
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const clientRef = useRef(null)

  useEffect(() => {
    const setup = async () => {
      // 1. 加载历史消息
      const res = await fetch(\`/api/databases/\${databaseId}/query\`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': \`Bearer \${apiKey}\`
        },
        body: JSON.stringify({
          query: \`SELECT * FROM messages WHERE room_id = '\${roomId}' 
                  ORDER BY created_at ASC LIMIT 100\`
        })
      })
      const data = await res.json()
      setMessages(data.rows || [])

      // 2. 连接 Realtime
      const client = createRealtimeClient({ apiKey })
      clientRef.current = client
      await client.connect()

      // 3. 订阅消息表
      const channel = client.channel(\`db:\${databaseId}:messages\`)

      // 4. 监听新消息
      channel.on('INSERT', (change) => {
        const newMsg = change.new
        // 只添加当前房间的消息
        if (newMsg.room_id === roomId) {
          setMessages(prev => {
            // 避免重复
            if (prev.some(m => m.id === newMsg.id)) return prev
            return [...prev, newMsg]
          })
        }
      })

      // 5. 监听消息更新
      channel.on('UPDATE', (change) => {
        if (change.new.room_id === roomId) {
          setMessages(prev => 
            prev.map(m => m.id === change.new.id ? change.new : m)
          )
        }
      })

      // 6. 监听消息删除
      channel.on('DELETE', (change) => {
        if (change.old.room_id === roomId) {
          setMessages(prev => prev.filter(m => m.id !== change.old.id))
        }
      })

      channel.subscribe(() => setIsConnected(true))
    }

    setup()

    return () => {
      clientRef.current?.disconnect()
    }
  }, [apiKey, databaseId, roomId])

  // 发送消息
  const sendMessage = async () => {
    if (!newMessage.trim()) return

    await fetch(\`/api/databases/\${databaseId}/query\`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': \`Bearer \${apiKey}\`
      },
      body: JSON.stringify({
        query: \`INSERT INTO messages (room_id, user_id, username, content) 
                VALUES ('\${roomId}', '\${userId}', '\${username}', 
                        '\${newMessage.replace(/'/g, "''")}')\`
      })
    })

    setNewMessage('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '600px' }}>
      {/* 头部 */}
      <div style={{ padding: '16px', borderBottom: '1px solid #ddd' }}>
        <h2>聊天室: {roomId}</h2>
        <div>状态: {isConnected ? '✅ 已连接' : '❌ 未连接'}</div>
      </div>

      {/* 消息列表 */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {messages.map(msg => {
          const isOwn = msg.user_id === userId
          return (
            <div key={msg.id} style={{ 
              marginBottom: '12px',
              textAlign: isOwn ? 'right' : 'left'
            }}>
              <div style={{ fontSize: '12px', color: '#666' }}>
                {isOwn ? '我' : msg.username} · 
                {new Date(msg.created_at).toLocaleTimeString()}
              </div>
              <div style={{
                display: 'inline-block',
                padding: '10px',
                borderRadius: '12px',
                backgroundColor: isOwn ? '#0969da' : '#f6f8fa',
                color: isOwn ? 'white' : 'black',
                maxWidth: '70%'
              }}>
                {msg.content}
              </div>
            </div>
          )
        })}
      </div>

      {/* 输入框 */}
      <div style={{ padding: '16px', borderTop: '1px solid #ddd' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="输入消息..."
            style={{ flex: 1, padding: '8px', borderRadius: '6px' }}
            disabled={!isConnected}
          />
          <button 
            onClick={sendMessage}
            disabled={!isConnected || !newMessage.trim()}
            style={{ padding: '8px 16px', borderRadius: '6px' }}
          >
            发送
          </button>
        </div>
      </div>
    </div>
  )
}

// 使用示例
<ChatApp
  apiKey="YOUR_API_KEY"
  databaseId="YOUR_DATABASE_ID"
  roomId="general"
  userId="user_123"
  username="张三"
/>`}
          </pre>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>步骤 3: 多房间切换</h3>
          <pre style={{
            padding: '16px',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'monospace',
            overflow: 'auto'
          }}>
            {`export function MultiRoomChat() {
  const [currentRoom, setCurrentRoom] = useState('general')
  const rooms = ['general', 'tech', 'random']

  return (
    <div>
      {/* 房间选择器 */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        {rooms.map(room => (
          <button
            key={room}
            onClick={() => setCurrentRoom(room)}
            style={{
              padding: '8px 16px',
              backgroundColor: currentRoom === room ? '#0969da' : '#f6f8fa',
              color: currentRoom === room ? 'white' : 'black',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
          >
            #{room}
          </button>
        ))}
      </div>

      {/* 聊天组件 */}
      <ChatApp
        apiKey="YOUR_API_KEY"
        databaseId="YOUR_DATABASE_ID"
        roomId={currentRoom}
        userId="user_123"
        username="张三"
      />
    </div>
  )
}`}
          </pre>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>关键功能说明</h3>
          <div style={{
            padding: '16px',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            fontSize: '14px',
            lineHeight: '1.8'
          }}>
            <p style={{ marginBottom: '12px' }}><strong>1. 房间隔离：</strong></p>
            <ul style={{ marginLeft: '20px', marginBottom: '16px' }}>
              <li>通过 <code>room_id</code> 字段区分不同聊天室</li>
              <li>客户端过滤确保只显示当前房间消息</li>
              <li>支持动态切换房间</li>
            </ul>

            <p style={{ marginBottom: '12px' }}><strong>2. 实时推送：</strong></p>
            <ul style={{ marginLeft: '20px', marginBottom: '16px' }}>
              <li>监听 INSERT 事件接收新消息</li>
              <li>监听 UPDATE 事件同步消息编辑</li>
              <li>监听 DELETE 事件移除已删除消息</li>
            </ul>

            <p style={{ marginBottom: '12px' }}><strong>3. 消息去重：</strong></p>
            <ul style={{ marginLeft: '20px', marginBottom: '16px' }}>
              <li>检查消息 ID 避免重复添加</li>
              <li>历史消息和实时消息无缝衔接</li>
            </ul>

            <p style={{ marginBottom: '12px' }}><strong>4. 连接管理：</strong></p>
            <ul style={{ marginLeft: '20px' }}>
              <li>组件卸载时自动断开连接</li>
              <li>显示连接状态</li>
              <li>禁用离线时的输入</li>
            </ul>
          </div>
        </div>

        <div style={{
          padding: '16px',
          backgroundColor: '#fff8c5',
          borderRadius: '6px',
          border: '1px solid #d4a72c',
          fontSize: '14px'
        }}>
          <p style={{ margin: 0, marginBottom: '8px' }}>
            <strong>🎯 完整示例文件：</strong>
          </p>
          <ul style={{ margin: 0, marginLeft: '20px' }}>
            <li><code>examples/realtime-chat-app.tsx</code> - React 组件版本</li>
            <li><code>examples/realtime-chat-standalone.html</code> - 独立 HTML 版本（可直接在浏览器打开）</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
