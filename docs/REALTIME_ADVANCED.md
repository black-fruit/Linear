# Realtime 高级功能文档

## 📚 目录

1. [基础使用](#基础使用)
2. [过滤功能](#过滤功能)
3. [高级订阅](#高级订阅)
4. [性能优化](#性能优化)
5. [错误处理](#错误处理)
6. [最佳实践](#最佳实践)
7. [完整示例](#完整示例)

---

## 基础使用

### 快速开始

```typescript
import { createRealtimeClient } from '@/lib/realtime-client'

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

// 5. 开始订阅
channel.subscribe()
```

### 事件类型

Realtime 支持三种数据变更事件：

#### INSERT - 插入事件
当向表中插入新记录时触发。

```typescript
channel.on('INSERT', (change) => {
  console.log('新增记录')
  console.log('数据:', change.new)
  console.log('表名:', change.table)
  console.log('时间:', change.commit_timestamp)
})
```

**事件数据结构:**
```typescript
{
  type: 'INSERT',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  new: {
    id: 1,
    name: '张三',
    email: 'zhang@example.com',
    created_at: '2024-01-01T12:00:00.000Z'
  },
  old: null
}
```

#### UPDATE - 更新事件
当更新表中的记录时触发。

```typescript
channel.on('UPDATE', (change) => {
  console.log('更新记录')
  console.log('旧数据:', change.old)
  console.log('新数据:', change.new)
  
  // 比较变更
  const changedFields = Object.keys(change.new).filter(
    key => change.old[key] !== change.new[key]
  )
  console.log('变更字段:', changedFields)
})
```

**事件数据结构:**
```typescript
{
  type: 'UPDATE',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  old: {
    id: 1,
    name: '张三',
    email: 'old@example.com'
  },
  new: {
    id: 1,
    name: '张三',
    email: 'new@example.com'
  }
}
```

#### DELETE - 删除事件
当从表中删除记录时触发。

```typescript
channel.on('DELETE', (change) => {
  console.log('删除记录')
  console.log('被删除的数据:', change.old)
})
```

**事件数据结构:**
```typescript
{
  type: 'DELETE',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  old: {
    id: 1,
    name: '张三',
    email: 'zhang@example.com'
  },
  new: null
}
```

#### 通配符 - 监听所有事件

```typescript
channel.on('*', (change) => {
  console.log('事件类型:', change.type)
  console.log('表名:', change.table)
  
  switch(change.type) {
    case 'INSERT':
      console.log('新增:', change.new)
      break
    case 'UPDATE':
      console.log('更新:', change.old, '->', change.new)
      break
    case 'DELETE':
      console.log('删除:', change.old)
      break
  }
})
```

---

## 过滤功能

### 客户端过滤

虽然服务器端暂不支持行级过滤，但可以在客户端实现过滤逻辑：

#### 1. 基于字段值过滤

```typescript
channel.on('INSERT', (change) => {
  // 只处理特定条件的记录
  if (change.new.status === 'active') {
    console.log('新的活跃用户:', change.new)
  }
})
```

#### 2. 基于多个条件过滤

```typescript
channel.on('UPDATE', (change) => {
  // 复杂条件过滤
  if (
    change.new.age >= 18 &&
    change.new.country === 'CN' &&
    change.new.verified === true
  ) {
    console.log('符合条件的更新:', change.new)
  }
})
```

#### 3. 基于变更字段过滤

```typescript
channel.on('UPDATE', (change) => {
  // 只关注特定字段的变更
  if (change.old.email !== change.new.email) {
    console.log('邮箱已更改:', {
      old: change.old.email,
      new: change.new.email
    })
  }
})
```

#### 4. 使用过滤函数

```typescript
// 创建过滤器
function createFilter(conditions: Record<string, any>) {
  return (change: RealtimeChange) => {
    const data = change.new || change.old
    return Object.entries(conditions).every(
      ([key, value]) => data[key] === value
    )
  }
}

// 使用过滤器
const activeUserFilter = createFilter({ status: 'active', verified: true })

channel.on('*', (change) => {
  if (activeUserFilter(change)) {
    console.log('符合条件的变更:', change)
  }
})
```

### 高级过滤模式

#### 1. 正则表达式过滤

```typescript
channel.on('INSERT', (change) => {
  // 邮箱域名过滤
  const emailPattern = /@example\.com$/
  if (emailPattern.test(change.new.email)) {
    console.log('Example.com 用户:', change.new)
  }
})
```

#### 2. 范围过滤

```typescript
channel.on('UPDATE', (change) => {
  // 年龄范围过滤
  const age = change.new.age
  if (age >= 18 && age <= 65) {
    console.log('工作年龄段用户:', change.new)
  }
})
```

#### 3. 数组包含过滤

```typescript
channel.on('*', (change) => {
  const data = change.new || change.old
  const allowedRoles = ['admin', 'moderator', 'editor']
  
  if (allowedRoles.includes(data.role)) {
    console.log('特权用户变更:', change)
  }
})
```

#### 4. 自定义过滤类

```typescript
class RealtimeFilter {
  private filters: Array<(change: any) => boolean> = []

  where(field: string, operator: string, value: any) {
    this.filters.push((change) => {
      const data = change.new || change.old
      switch(operator) {
        case '=': return data[field] === value
        case '!=': return data[field] !== value
        case '>': return data[field] > value
        case '<': return data[field] < value
        case '>=': return data[field] >= value
        case '<=': return data[field] <= value
        case 'in': return value.includes(data[field])
        case 'like': return new RegExp(value).test(data[field])
        default: return true
      }
    })
    return this
  }

  test(change: any): boolean {
    return this.filters.every(filter => filter(change))
  }
}

// 使用示例
const filter = new RealtimeFilter()
  .where('age', '>=', 18)
  .where('country', '=', 'CN')
  .where('status', 'in', ['active', 'pending'])

channel.on('*', (change) => {
  if (filter.test(change)) {
    console.log('符合所有条件:', change)
  }
})
```

---

## 高级订阅

### 多表订阅

```typescript
// 订阅多个表
const tables = ['users', 'posts', 'comments']

tables.forEach(tableName => {
  const channel = client.channel(`db:${databaseId}:${tableName}`)
  
  channel.on('*', (change) => {
    console.log(`${tableName} 表变更:`, change.type)
  })
  
  channel.subscribe()
})
```

### 条件订阅

```typescript
// 根据条件动态订阅
async function subscribeIfNeeded(tableName: string, condition: boolean) {
  if (condition) {
    const channel = client.channel(`db:${databaseId}:${tableName}`)
    channel.on('*', handleChange)
    channel.subscribe()
    return channel
  }
  return null
}

// 使用
const userChannel = await subscribeIfNeeded('users', userHasPermission)
```

### 订阅管理

```typescript
class SubscriptionManager {
  private subscriptions: Map<string, any> = new Map()

  subscribe(tableName: string, handler: Function) {
    const channel = client.channel(`db:${databaseId}:${tableName}`)
    channel.on('*', handler)
    channel.subscribe()
    this.subscriptions.set(tableName, channel)
  }

  unsubscribe(tableName: string) {
    const channel = this.subscriptions.get(tableName)
    if (channel) {
      channel.unsubscribe()
      this.subscriptions.delete(tableName)
    }
  }

  unsubscribeAll() {
    this.subscriptions.forEach(channel => channel.unsubscribe())
    this.subscriptions.clear()
  }
}

// 使用
const manager = new SubscriptionManager()
manager.subscribe('users', handleUserChange)
manager.subscribe('posts', handlePostChange)

// 清理
manager.unsubscribeAll()
```

---

## 性能优化

### 1. 防抖处理

```typescript
function debounce(func: Function, wait: number) {
  let timeout: NodeJS.Timeout
  return function(...args: any[]) {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

// 使用防抖
const debouncedHandler = debounce((change) => {
  console.log('处理变更:', change)
  updateUI(change)
}, 300)

channel.on('*', debouncedHandler)
```

### 2. 节流处理

```typescript
function throttle(func: Function, limit: number) {
  let inThrottle: boolean
  return function(...args: any[]) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

// 使用节流
const throttledHandler = throttle((change) => {
  console.log('处理变更:', change)
}, 1000)

channel.on('*', throttledHandler)
```

### 3. 批量处理

```typescript
class BatchProcessor {
  private queue: any[] = []
  private timer: NodeJS.Timeout | null = null
  private batchSize = 10
  private batchDelay = 1000

  add(change: any) {
    this.queue.push(change)
    
    if (this.queue.length >= this.batchSize) {
      this.flush()
    } else if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.batchDelay)
    }
  }

  flush() {
    if (this.queue.length > 0) {
      console.log('批量处理:', this.queue.length, '条变更')
      processBatch(this.queue)
      this.queue = []
    }
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }
}

// 使用
const processor = new BatchProcessor()
channel.on('*', (change) => processor.add(change))
```

### 4. 选择性更新

```typescript
// 只更新变更的字段
channel.on('UPDATE', (change) => {
  const changedFields = Object.keys(change.new).filter(
    key => change.old[key] !== change.new[key]
  )
  
  // 只更新变更的字段
  changedFields.forEach(field => {
    updateField(field, change.new[field])
  })
})
```

---

## 错误处理

### 连接错误

```typescript
try {
  await client.connect()
} catch (error) {
  console.error('连接失败:', error)
  
  // 重试逻辑
  setTimeout(() => {
    client.connect()
  }, 5000)
}
```

### 订阅错误

```typescript
channel.on('error', (error) => {
  console.error('订阅错误:', error)
  
  // 重新订阅
  setTimeout(() => {
    channel.subscribe()
  }, 3000)
})
```

### 断线重连

```typescript
client.ws.addEventListener('close', () => {
  console.log('连接已断开，尝试重连...')
  
  // 自动重连（客户端已内置）
  // 或手动重连
  setTimeout(() => {
    client.connect().then(() => {
      // 重新订阅所有频道
      resubscribeAll()
    })
  }, 2000)
})
```

---

## 最佳实践

### 1. 组件生命周期管理

```typescript
// React 组件示例
useEffect(() => {
  const client = createRealtimeClient({ apiKey })
  
  const setupRealtime = async () => {
    await client.connect()
    
    const channel = client.channel(`db:${dbId}:${table}`)
    channel.on('*', handleChange)
    channel.subscribe()
  }
  
  setupRealtime()
  
  // 清理
  return () => {
    client.disconnect()
  }
}, [dbId, table])
```

### 2. 错误边界

```typescript
class RealtimeErrorBoundary {
  private client: RealtimeClient
  private maxRetries = 3
  private retryCount = 0

  constructor(client: RealtimeClient) {
    this.client = client
  }

  async connect() {
    try {
      await this.client.connect()
      this.retryCount = 0
    } catch (error) {
      if (this.retryCount < this.maxRetries) {
        this.retryCount++
        console.log(`重试 ${this.retryCount}/${this.maxRetries}`)
        await new Promise(resolve => setTimeout(resolve, 2000))
        return this.connect()
      } else {
        throw new Error('连接失败，已达最大重试次数')
      }
    }
  }
}
```

### 3. 日志记录

```typescript
class RealtimeLogger {
  log(event: string, data: any) {
    console.log(`[Realtime] ${event}:`, {
      timestamp: new Date().toISOString(),
      data
    })
  }

  error(event: string, error: any) {
    console.error(`[Realtime Error] ${event}:`, {
      timestamp: new Date().toISOString(),
      error: error.message,
      stack: error.stack
    })
  }
}

const logger = new RealtimeLogger()

channel.on('*', (change) => {
  logger.log('change', change)
})
```

### 4. 性能监控

```typescript
class RealtimeMonitor {
  private messageCount = 0
  private startTime = Date.now()

  recordMessage() {
    this.messageCount++
  }

  getStats() {
    const elapsed = (Date.now() - this.startTime) / 1000
    const rate = this.messageCount / elapsed
    
    return {
      totalMessages: this.messageCount,
      elapsedSeconds: elapsed,
      messagesPerSecond: rate.toFixed(2)
    }
  }
}

const monitor = new RealtimeMonitor()

channel.on('*', (change) => {
  monitor.recordMessage()
  
  // 每100条消息输出统计
  if (monitor.getStats().totalMessages % 100 === 0) {
    console.log('性能统计:', monitor.getStats())
  }
})
```

---

## 完整示例

### 实时聊天应用

```typescript
import { createRealtimeClient } from '@/lib/realtime-client'

class RealtimeChat {
  private client: RealtimeClient
  private channel: any
  private messages: any[] = []

  constructor(apiKey: string, roomId: string) {
    this.client = createRealtimeClient({ apiKey })
    this.init(roomId)
  }

  async init(roomId: string) {
    await this.client.connect()
    
    this.channel = this.client.channel(`db:${roomId}:messages`)
    
    // 监听新消息
    this.channel.on('INSERT', (change: any) => {
      this.messages.push(change.new)
      this.onNewMessage(change.new)
    })
    
    // 监听消息编辑
    this.channel.on('UPDATE', (change: any) => {
      const index = this.messages.findIndex(m => m.id === change.new.id)
      if (index !== -1) {
        this.messages[index] = change.new
        this.onMessageUpdated(change.new)
      }
    })
    
    // 监听消息删除
    this.channel.on('DELETE', (change: any) => {
      this.messages = this.messages.filter(m => m.id !== change.old.id)
      this.onMessageDeleted(change.old.id)
    })
    
    this.channel.subscribe()
  }

  onNewMessage(message: any) {
    console.log('新消息:', message)
    // 更新 UI
  }

  onMessageUpdated(message: any) {
    console.log('消息已编辑:', message)
    // 更新 UI
  }

  onMessageDeleted(messageId: string) {
    console.log('消息已删除:', messageId)
    // 更新 UI
  }

  disconnect() {
    this.client.disconnect()
  }
}

// 使用
const chat = new RealtimeChat('YOUR_API_KEY', 'DATABASE_ID')
```

### 实时仪表板

```typescript
class RealtimeDashboard {
  private client: RealtimeClient
  private stats = {
    totalUsers: 0,
    activeUsers: 0,
    totalOrders: 0,
    revenue: 0
  }

  constructor(apiKey: string, dbId: string) {
    this.client = createRealtimeClient({ apiKey })
    this.init(dbId)
  }

  async init(dbId: string) {
    await this.client.connect()
    
    // 监听用户表
    const usersChannel = this.client.channel(`db:${dbId}:users`)
    usersChannel.on('INSERT', () => {
      this.stats.totalUsers++
      this.updateDashboard()
    })
    usersChannel.subscribe()
    
    // 监听订单表
    const ordersChannel = this.client.channel(`db:${dbId}:orders`)
    ordersChannel.on('INSERT', (change: any) => {
      this.stats.totalOrders++
      this.stats.revenue += change.new.amount
      this.updateDashboard()
    })
    ordersChannel.subscribe()
  }

  updateDashboard() {
    console.log('仪表板数据:', this.stats)
    // 更新 UI
  }
}
```

### 协同编辑

```typescript
class CollaborativeEditor {
  private client: RealtimeClient
  private currentUserId: string
  private documentId: string

  constructor(apiKey: string, dbId: string, documentId: string, userId: string) {
    this.client = createRealtimeClient({ apiKey })
    this.documentId = documentId
    this.currentUserId = userId
    this.init(dbId)
  }

  async init(dbId: string) {
    await this.client.connect()
    
    const channel = this.client.channel(`db:${dbId}:documents`)
    
    channel.on('UPDATE', (change: any) => {
      // 忽略自己的更新
      if (change.new.editor_id === this.currentUserId) {
        return
      }
      
      // 只处理当前文档的更新
      if (change.new.id === this.documentId) {
        this.applyRemoteChanges(change.new.content)
      }
    })
    
    channel.subscribe()
  }

  applyRemoteChanges(content: string) {
    console.log('应用远程更改:', content)
    // 更新编辑器内容
  }
}
```

---

## 总结

Realtime 功能提供了强大的实时数据订阅能力。通过合理使用过滤、优化和错误处理，可以构建高性能的实时应用。

### 关键要点

1. ✅ 使用客户端过滤减少不必要的处理
2. ✅ 实现防抖/节流优化性能
3. ✅ 正确处理错误和重连
4. ✅ 在组件卸载时清理订阅
5. ✅ 监控性能指标
6. ✅ 使用批量处理减少 UI 更新

### 下一步

- 查看 [Realtime 快速开始](../REALTIME_QUICKSTART.md)
- 查看 [Realtime 调试指南](../REALTIME_DEBUG.md)
- 查看 [API 文档](./API_KEY_GUIDE.md)
