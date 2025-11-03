# Realtime 实时数据订阅指南

## 概述

Realtime 功能允许您通过 WebSocket 实时监听数据库表的变更事件（INSERT、UPDATE、DELETE），类似于 Supabase Realtime。

## 功能特性

- ✅ **实时变更通知** - 监听表的 INSERT、UPDATE、DELETE 事件
- ✅ **WebSocket 连接** - 基于 WebSocket 的长连接
- ✅ **API Key 认证** - 使用 API Key 进行安全认证
- ✅ **权限控制** - 继承用户的数据库访问权限
- ✅ **自动重连** - 连接断开时自动重连
- ✅ **心跳机制** - 保持连接活跃
- ✅ **多表订阅** - 同时订阅多个表的变更

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动服务器

```bash
npm run dev
```

服务器会在 `ws://localhost:3000/realtime` 启动 WebSocket 服务。

### 3. 使用测试页面

访问 `/dashboard/realtime-test` 进行可视化测试。

## 客户端使用

### 基础用法

```typescript
import { createRealtimeClient } from '@/lib/realtime-client'

// 创建客户端
const client = createRealtimeClient({
  apiKey: 'YOUR_API_KEY'
})

// 连接到服务器
await client.connect()

// 订阅表的变更
const channel = client.channel('db:DATABASE_ID:TABLE_NAME')

// 监听所有变更
channel.on('*', (change) => {
  console.log('变更事件:', change)
})

// 监听特定事件
channel.on('INSERT', (change) => {
  console.log('新增记录:', change.new)
})

channel.on('UPDATE', (change) => {
  console.log('更新记录:', {
    old: change.old,
    new: change.new
  })
})

channel.on('DELETE', (change) => {
  console.log('删除记录:', change.old)
})

// 开始订阅
channel.subscribe()

// 取消订阅
channel.unsubscribe()

// 断开连接
client.disconnect()
```

### React 组件示例

```typescript
'use client'

import { useEffect, useState } from 'react'
import { createRealtimeClient, RealtimeChange } from '@/lib/realtime-client'

export default function RealtimeDemo() {
  const [changes, setChanges] = useState<RealtimeChange[]>([])

  useEffect(() => {
    const client = createRealtimeClient({
      apiKey: 'YOUR_API_KEY'
    })

    const setupRealtime = async () => {
      await client.connect()

      const channel = client.channel('db:DATABASE_ID:users')

      channel.on('*', (change) => {
        setChanges(prev => [change, ...prev])
      })

      channel.subscribe()
    }

    setupRealtime()

    return () => {
      client.disconnect()
    }
  }, [])

  return (
    <div>
      <h1>实时变更</h1>
      {changes.map((change, index) => (
        <div key={index}>
          <strong>{change.type}</strong>: {JSON.stringify(change.new || change.old)}
        </div>
      ))}
    </div>
  )
}
```

## 频道格式

频道名称格式：`db:DATABASE_ID:TABLE_NAME`

- `DATABASE_ID`: 数据库 ID（从数据库列表获取）
- `TABLE_NAME`: 要监听的表名

示例：
```
db:clx123abc:users
db:clx123abc:posts
db:clx123abc:comments
```

## 事件类型

### INSERT 事件

当向表中插入新记录时触发。

```typescript
{
  type: 'INSERT',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  new: {
    id: 1,
    name: '张三',
    email: 'zhang@example.com'
  }
}
```

### UPDATE 事件

当更新表中的记录时触发。

```typescript
{
  type: 'UPDATE',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  old: {
    id: 1,
    name: '张三',
    email: 'zhang@example.com'
  },
  new: {
    id: 1,
    name: '李四',
    email: 'zhang@example.com'
  }
}
```

### DELETE 事件

当从表中删除记录时触发。

```typescript
{
  type: 'DELETE',
  table: 'users',
  schema: 'public',
  commit_timestamp: '2024-01-01T12:00:00.000Z',
  old: {
    id: 1,
    name: '李四',
    email: 'zhang@example.com'
  }
}
```

## API 参考

### RealtimeClient

#### 构造函数

```typescript
new RealtimeClient(options: RealtimeClientOptions)
```

**参数：**
- `apiKey`: string - API Key
- `wsUrl?`: string - WebSocket URL（可选，默认自动检测）

#### 方法

##### connect()

连接到 Realtime 服务器。

```typescript
await client.connect()
```

##### disconnect()

断开连接。

```typescript
client.disconnect()
```

##### channel(channelName: string)

创建或获取频道。

```typescript
const channel = client.channel('db:DATABASE_ID:TABLE_NAME')
```

##### isConnected

获取连接状态。

```typescript
if (client.isConnected) {
  console.log('已连接')
}
```

### RealtimeChannel

#### 方法

##### on(event, callback)

监听事件。

```typescript
channel.on('INSERT', (change) => {
  console.log('新增:', change.new)
})
```

**事件类型：**
- `'INSERT'` - 插入事件
- `'UPDATE'` - 更新事件
- `'DELETE'` - 删除事件
- `'*'` - 所有事件

##### subscribe(callback?)

开始订阅。

```typescript
const subscription = channel.subscribe((status) => {
  console.log('订阅状态:', status)
})
```

##### unsubscribe()

取消订阅。

```typescript
channel.unsubscribe()
```

## 技术实现

### 服务器端

1. **WebSocket 服务器** - 基于 `ws` 库
2. **PostgreSQL LISTEN/NOTIFY** - 使用 PostgreSQL 的发布/订阅机制
3. **触发器** - 自动为表创建触发器捕获变更
4. **权限验证** - 验证用户对数据库的访问权限

### 客户端

1. **WebSocket 连接** - 浏览器原生 WebSocket API
2. **自动重连** - 指数退避重连策略
3. **心跳机制** - 定期发送心跳保持连接
4. **事件分发** - 基于事件类型分发到不同的回调

### 数据流

```
数据库变更 → PostgreSQL 触发器 → NOTIFY → WebSocket 服务器 → 客户端
```

## 性能优化

1. **连接复用** - 多个订阅共享同一个 WebSocket 连接
2. **批量通知** - 服务器端批量处理通知
3. **选择性订阅** - 只订阅需要的表
4. **自动清理** - 断开连接时自动清理资源

## 安全性

1. **API Key 认证** - 所有连接必须提供有效的 API Key
2. **权限继承** - 继承用户的数据库访问权限
3. **数据隔离** - 用户只能订阅自己有权限的数据库
4. **连接限制** - 可配置每个用户的最大连接数

## 故障排除

### 连接失败

**问题：** 无法连接到 Realtime 服务器

**解决方案：**
1. 检查 API Key 是否有效
2. 确认服务器已启动（`npm run dev`）
3. 检查防火墙设置
4. 查看浏览器控制台错误信息

### 收不到变更通知

**问题：** 订阅成功但收不到变更事件

**解决方案：**
1. 确认表名正确
2. 检查数据库 ID 是否正确
3. 确认有权限访问该数据库
4. 检查触发器是否创建成功
5. 尝试手动执行 SQL 操作测试

### 连接频繁断开

**问题：** WebSocket 连接不稳定

**解决方案：**
1. 检查网络连接
2. 增加心跳频率
3. 检查服务器日志
4. 调整重连策略

## 限制和注意事项

1. **表必须存在** - 订阅前确保表已创建
2. **触发器权限** - 需要有创建触发器的权限
3. **连接数限制** - 建议每个客户端不超过 10 个订阅
4. **消息大小** - 单条消息不超过 1MB
5. **延迟** - 通常在 100ms 以内，取决于网络和数据库负载

## 最佳实践

1. **及时清理** - 组件卸载时断开连接
2. **错误处理** - 添加错误处理逻辑
3. **重连策略** - 使用指数退避避免服务器压力
4. **选择性订阅** - 只订阅必要的表和事件
5. **数据验证** - 验证接收到的数据格式

## 示例场景

### 实时聊天

```typescript
const channel = client.channel('db:DATABASE_ID:messages')

channel.on('INSERT', (change) => {
  displayNewMessage(change.new)
})

channel.subscribe()
```

### 实时仪表板

```typescript
const channel = client.channel('db:DATABASE_ID:metrics')

channel.on('*', (change) => {
  updateDashboard(change)
})

channel.subscribe()
```

### 协同编辑

```typescript
const channel = client.channel('db:DATABASE_ID:documents')

channel.on('UPDATE', (change) => {
  if (change.new.editor_id !== currentUserId) {
    syncDocument(change.new)
  }
})

channel.subscribe()
```

## 与 Supabase Realtime 的对比

| 功能 | 本系统 | Supabase |
|------|--------|----------|
| WebSocket 连接 | ✅ | ✅ |
| 表变更监听 | ✅ | ✅ |
| 行级过滤 | ❌ | ✅ |
| Presence | ❌ | ✅ |
| Broadcast | ❌ | ✅ |
| 权限控制 | ✅ | ✅ |
| 自动重连 | ✅ | ✅ |

## 未来计划

- [ ] 行级过滤支持
- [ ] Presence 功能（在线状态）
- [ ] Broadcast 功能（广播消息）
- [ ] 更细粒度的权限控制
- [ ] 性能监控和统计
- [ ] 集群支持

## 相关资源

- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
- [PostgreSQL LISTEN/NOTIFY](https://www.postgresql.org/docs/current/sql-notify.html)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)
