# API Key 使用指南

## 概述

API Key 功能允许用户通过 HTTP 请求访问系统 API，无需登录。每个用户可以生成一个唯一的 API Key，该 Key 拥有与用户账户相同的权限。

## 生成 API Key

1. 登录系统后，访问 Dashboard
2. 点击侧边栏的 "API Keys" 菜单
3. 点击 "生成 API Key" 按钮
4. 复制生成的 API Key 并妥善保管

**注意：** 
- API Key 只在生成时完整显示一次
- 刷新页面后将只显示部分 Key（前8位和后4位）
- 如果丢失 API Key，需要重新生成（旧的 Key 将失效）

## 使用 API Key

在 HTTP 请求的 Authorization header 中添加 Bearer Token：

```bash
Authorization: Bearer YOUR_API_KEY
```

## API 示例

### 1. 获取数据库列表

```bash
curl -X GET https://your-domain.com/api/databases \
  -H "Authorization: Bearer sk_your_api_key_here"
```

### 2. 获取数据库详情

```bash
curl -X GET https://your-domain.com/api/databases/DATABASE_ID \
  -H "Authorization: Bearer sk_your_api_key_here"
```

### 3. 执行 SQL 查询

```bash
curl -X POST https://your-domain.com/api/databases/DATABASE_ID/query \
  -H "Authorization: Bearer sk_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "SELECT * FROM users LIMIT 10"
  }'
```

### 4. 获取数据库表列表

```bash
curl -X GET https://your-domain.com/api/databases/DATABASE_ID/tables \
  -H "Authorization: Bearer sk_your_api_key_here"
```

### 5. 获取表数据（分页）

```bash
curl -X POST https://your-domain.com/api/databases/DATABASE_ID/table-data \
  -H "Authorization: Bearer sk_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "tableName": "users",
    "page": 1,
    "pageSize": 50
  }'
```

### 6. 创建数据库（仅 SUPER_ADMIN）

```bash
curl -X POST https://your-domain.com/api/databases \
  -H "Authorization: Bearer sk_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "USER_ID",
    "name": "my_database",
    "expiresAt": "2025-12-31T23:59:59Z"
  }'
```

### 7. 获取用户列表（仅 SUPER_ADMIN）

```bash
curl -X GET https://your-domain.com/api/users \
  -H "Authorization: Bearer sk_your_api_key_here"
```

## 权限说明

API Key 的权限与用户账户权限相同：

### TENANT 用户
- 可以访问自己的数据库
- 可以执行查询和查看数据
- 不能创建/删除数据库
- 不能访问其他用户的数据

### SUPER_ADMIN 用户
- 拥有所有权限
- 可以访问所有数据库
- 可以创建/删除数据库
- 可以管理用户

## 安全建议

1. **妥善保管 API Key**
   - 不要在代码中硬编码 API Key
   - 使用环境变量存储 API Key
   - 不要将 API Key 提交到版本控制系统

2. **定期轮换 API Key**
   - 建议定期重新生成 API Key
   - 如果怀疑 Key 泄露，立即重新生成

3. **使用 HTTPS**
   - 生产环境必须使用 HTTPS
   - 避免在不安全的网络中传输 API Key

4. **监控使用情况**
   - 定期检查 API 访问日志
   - 发现异常访问及时处理

## 错误处理

### 401 Unauthorized
- API Key 无效或已过期
- 未提供 Authorization header

### 403 Forbidden
- 权限不足
- 尝试访问其他用户的资源

### 404 Not Found
- 资源不存在

### 500 Internal Server Error
- 服务器错误
- 检查请求参数和数据格式

## 技术实现

### 认证流程

1. 客户端在请求头中发送 API Key
2. Middleware 拦截请求并验证 API Key
3. 如果有效，将用户信息添加到请求头
4. API 路由从请求头获取用户信息
5. 执行权限检查和业务逻辑

### 代码示例

```typescript
// 使用 API Key 认证
const response = await fetch('/api/databases', {
  headers: {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json'
  }
})

const databases = await response.json()
```

## 常见问题

### Q: API Key 会过期吗？
A: 不会。API Key 永久有效，除非用户手动删除或重新生成。

### Q: 可以同时拥有多个 API Key 吗？
A: 不可以。每个用户只能有一个 API Key。重新生成会使旧的 Key 失效。

### Q: API Key 和 Session 有什么区别？
A: Session 用于浏览器登录，有过期时间。API Key 用于程序化访问，永久有效。

### Q: 如何撤销 API Key？
A: 在 API Keys 页面点击"删除"按钮即可撤销。

### Q: API Key 存储在哪里？
A: API Key 以明文形式存储在数据库中，因为需要用于验证。请确保数据库安全。
