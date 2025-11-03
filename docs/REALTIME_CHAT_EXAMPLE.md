# Realtime Chat App 完整示例

## 📚 概述

这是一个使用 Realtime 功能构建的完整聊天应用示例，支持：
- ✅ 指定 Room ID（聊天室）
- ✅ 实时消息推送
- ✅ 历史消息加载
- ✅ 多用户聊天
- ✅ 消息更新和删除
- ✅ 在线状态显示

## 🚀 快速开始

### 步骤 1: 创建数据库表

在 SQL 编辑器中执行：

```sql
CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(100) NOT NULL,
  user_id VARCHAR(100) NOT NULL,
  username VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX idx_messages_room_id ON messages(room_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);
```

### 步骤 2: 生成 API Key

1. 访问 `/dashboard/api-keys`
2. 点击"生成 API Key"
3. 复制生成的 API Key

### 步骤 3: 选择使用方式

#### 方式 A: 使用独立 HTML 文件（最简单）

1. 打开 `examples/realtime-chat-standalone.html`
2. 在浏览器中打开
3. 填写配置信息：
   - API Key
   - Database ID
   - Room ID（聊天室名称）
   - 用户名
4. 点击"开始聊天"

#### 方式 B: 在 Next.js 应用中使用

```typescript
import RealtimeChatApp from '@/examples/realtime-chat-app'

export default function ChatPage() {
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
```

## 📖 功能说明

### 1. 指定 Room ID

每个聊天室通过 `room_id` 区分：

```typescript
// 加入 "general" 聊天室
<RealtimeChatApp roomId="general" ... />

// 加入 "tech" 聊天室
<RealtimeChatApp roomId="tech" ... />

// 加入 "random" 聊天室
<RealtimeChatApp roomId="random" ... />
```

### 2. 实时消息推送

使用 Realtime 订阅 `messages` 表：

```typescript
const channel = client.channel(`db:${databaseId}:messages`)

// 监听新消息
channel.on('INSERT', (change) => {
  const newMsg = change.new
  
  // 只添加当前房间的消息
  if (newMsg.room_id === roomId) {
    setMessages(prev => [...prev, newMsg])
  }
})

channel.subscribe()
```

### 3. 过滤房间消息

客户端过滤确保只显示当前房间的消息：

```typescript
// INSERT 事件
if (newMsg.room_id === roomId) {
  // 添加到消息列表
}

// UPDATE 事件
if (updatedMsg.room_id === roomId) {
  // 更新消息
}

// DELETE 事件
if (deletedMsg.room_id === roomId) {
  // 删除消息
}
```

### 4. 发送消息

通过 API 插入新消息：

```typescript
const response = await fetch(`/api/databases/${databaseId}/query`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  },
  body: JSON.stringify({
    query: `INSERT INTO messages (room_id, user_id, username, content) 
            VALUES ('${roomId}', '${userId}', '${username}', '${content}')`
  })
})
```

### 5. 加载历史消息

应用启动时加载历史消息：

```typescript
const response = await fetch(`/api/databases/${databaseId}/query`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  },
  body: JSON.stringify({
    query: `SELECT * FROM messages 
            WHERE room_id = '${roomId}' 
            ORDER BY created_at ASC 
            LIMIT 100`
  })
})
```

## 🎨 高级功能

### 多房间切换

```typescript
export function MultiRoomChat() {
  const [currentRoom, setCurrentRoom] = useState('general')
  const rooms = ['general', 'tech', 'random']

  return (
    <div>
      {/* 房间选择器 */}
      <div style={{ display: 'flex', gap: '8px' }}>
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
        roomId={currentRoom}
        {...otherProps}
      />
    </div>
  )
}
```

### 在线用户列表

创建 `online_users` 表：

```sql
CREATE TABLE online_users (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(100) NOT NULL,
  user_id VARCHAR(100) NOT NULL,
  username VARCHAR(100) NOT NULL,
  last_seen TIMESTAMP DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);
```

订阅在线用户变更：

```typescript
const usersChannel = client.channel(`db:${databaseId}:online_users`)

usersChannel.on('*', (change) => {
  if (change.new?.room_id === roomId || change.old?.room_id === roomId) {
    // 更新在线用户列表
    loadOnlineUsers()
  }
})

usersChannel.subscribe()
```

### 消息已读状态

扩展 `messages` 表：

```sql
ALTER TABLE messages ADD COLUMN read_by TEXT[] DEFAULT '{}';
```

标记消息为已读：

```typescript
const markAsRead = async (messageId: number) => {
  await fetch(`/api/databases/${databaseId}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      query: `UPDATE messages 
              SET read_by = array_append(read_by, '${userId}') 
              WHERE id = ${messageId} 
              AND NOT ('${userId}' = ANY(read_by))`
    })
  })
}
```

### 输入状态提示

创建 `typing_status` 表：

```sql
CREATE TABLE typing_status (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(100) NOT NULL,
  user_id VARCHAR(100) NOT NULL,
  username VARCHAR(100) NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);
```

显示"正在输入..."：

```typescript
const typingChannel = client.channel(`db:${databaseId}:typing_status`)

typingChannel.on('INSERT', (change) => {
  if (change.new.room_id === roomId && change.new.user_id !== userId) {
    showTypingIndicator(change.new.username)
  }
})

typingChannel.on('DELETE', (change) => {
  if (change.old.room_id === roomId) {
    hideTypingIndicator(change.old.username)
  }
})

typingChannel.subscribe()
```

### 消息编辑和删除

编辑消息：

```typescript
const editMessage = async (messageId: number, newContent: string) => {
  await fetch(`/api/databases/${databaseId}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      query: `UPDATE messages 
              SET content = '${newContent.replace(/'/g, "''")}' 
              WHERE id = ${messageId} 
              AND user_id = '${userId}'`
    })
  })
}
```

删除消息：

```typescript
const deleteMessage = async (messageId: number) => {
  await fetch(`/api/databases/${databaseId}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      query: `DELETE FROM messages 
              WHERE id = ${messageId} 
              AND user_id = '${userId}'`
    })
  })
}
```

## 🔧 性能优化

### 1. 消息分页

```typescript
const loadMoreMessages = async (offset: number) => {
  const response = await fetch(`/api/databases/${databaseId}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      query: `SELECT * FROM messages 
              WHERE room_id = '${roomId}' 
              ORDER BY created_at DESC 
              LIMIT 50 OFFSET ${offset}`
    })
  })
}
```

### 2. 消息缓存

```typescript
const messageCache = new Map<string, Message[]>()

const getCachedMessages = (roomId: string) => {
  if (!messageCache.has(roomId)) {
    messageCache.set(roomId, [])
  }
  return messageCache.get(roomId)!
}
```

### 3. 防抖输入状态

```typescript
const debounce = (func: Function, wait: number) => {
  let timeout: NodeJS.Timeout
  return (...args: any[]) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

const updateTypingStatus = debounce(() => {
  // 更新输入状态
}, 500)
```

## 📱 响应式设计

```css
@media (max-width: 768px) {
  .chat-container {
    height: 100vh;
    border-radius: 0;
  }

  .message-content {
    max-width: 85%;
  }
}
```

## 🎯 完整示例文件

- `examples/realtime-chat-app.tsx` - React/Next.js 组件
- `examples/realtime-chat-standalone.html` - 独立 HTML 文件

## 🐛 故障排除

### 问题 1: 收不到消息

**解决方案:**
1. 检查 Realtime 连接状态
2. 确认表名和 room_id 正确
3. 查看浏览器控制台日志
4. 检查触发器是否创建

### 问题 2: 消息重复

**解决方案:**
```typescript
// 添加去重逻辑
if (!messages.some(m => m.id === newMsg.id)) {
  setMessages(prev => [...prev, newMsg])
}
```

### 问题 3: 连接断开

**解决方案:**
```typescript
// 添加自动重连
ws.onclose = () => {
  setTimeout(() => {
    connectRealtime()
  }, 3000)
}
```

## 🎉 总结

这个示例展示了如何使用 Realtime 功能构建一个完整的聊天应用，支持：

- ✅ 多房间聊天
- ✅ 实时消息推送
- ✅ 历史消息加载
- ✅ 消息编辑和删除
- ✅ 在线状态
- ✅ 输入状态提示

你可以基于这个示例扩展更多功能！
