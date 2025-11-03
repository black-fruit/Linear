# Linear - PostgreSQL 多租户管理平台

企业级 PostgreSQL 数据库管理 SaaS 平台，支持多租户数据库分配、在线管理、实时订阅和 API 访问。

## ✨ 核心特性

### 🔐 认证与权限
- 双角色系统（超级管理员 / 普通租户）
- API Key 认证，支持程序化访问
- bcrypt 密码加密 + JWT 会话管理

### 🗄️ 数据库管理
- 自动创建和分配独立 PostgreSQL 数据库
- 多租户架构，数据完全隔离
- 数据库有效期控制
- 在线 SQL 编辑器（支持语法高亮）
- 表数据可视化编辑

### ⚡ 实时功能
- WebSocket 实时订阅（类 Supabase Realtime）
- 监听数据库表的 INSERT/UPDATE/DELETE 事件
- 支持多通道订阅

### 🎨 用户界面
- GitHub 风格 UI（基于 Primer Design System）
- 响应式设计
- 内置交互式 API 文档

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- PostgreSQL >= 12
- npm / yarn / pnpm

### 安装配置

**1. 克隆并安装依赖**
```bash
git clone <repository-url>
cd linear
npm install
```

**2. 配置环境变量**

复制 `.env.local` 并修改配置：

```env
# 主数据库连接（存储用户和数据库元信息）
DATABASE_URL="postgresql://user:password@localhost:5432/linear_db"

# NextAuth 配置
NEXTAUTH_SECRET="your-random-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# PostgreSQL 管理员凭据（用于创建租户数据库）
PG_ADMIN_HOST="localhost"
PG_ADMIN_PORT="5432"
PG_ADMIN_USER="postgres"
PG_ADMIN_PASSWORD="postgres"
```

**3. 初始化数据库**
```bash
# 创建主数据库
psql -U postgres -c "CREATE DATABASE linear_db;"

# 运行迁移
npm run db:migrate

# 创建管理员账号（用户名: admin, 密码: admin123）
npm run db:seed
```

**4. 启动服务**
```bash
npm run dev
```

访问 http://localhost:3000，使用 `admin` / `admin123` 登录。

> ⚠️ 首次登录后请立即修改默认密码

## 📖 使用指南

### 管理员操作

1. 登录系统后进入「用户管理」
2. 创建租户账号
3. 为租户分配数据库（可设置有效期）
4. 监控所有数据库状态

### 租户操作

1. 登录查看分配的数据库
2. 使用在线 SQL 编辑器执行查询
3. 可视化编辑表数据
4. 复制连接字符串用于外部应用
5. 生成 API Key 进行程序化访问

### API 访问

生成 API Key 后，可通过 HTTP 请求访问：

```bash
curl http://localhost:3000/api/databases \
  -H "Authorization: Bearer YOUR_API_KEY"
```

### 实时订阅

使用 WebSocket 监听数据库变更：

```typescript
import { createRealtimeClient } from '@/lib/realtime-client'

const client = createRealtimeClient({ apiKey: 'YOUR_API_KEY' })
await client.connect()

const channel = client.channel('db:DATABASE_ID:TABLE_NAME')
channel.on('INSERT', (change) => {
  console.log('新增记录:', change.new)
})
channel.subscribe()
```

更多示例请查看 `docs/` 和 `examples/` 目录。

## 🛠️ 技术栈

- **框架**: Next.js 16 (App Router)
- **UI**: Primer React + Primer CSS
- **数据库**: PostgreSQL + Prisma ORM
- **认证**: NextAuth.js + JWT
- **实时通信**: WebSocket (ws)
- **语言**: TypeScript
- **代码编辑器**: CodeMirror

## 📁 项目结构

```
linear/
├── app/
│   ├── api/                   # API 路由
│   │   ├── auth/             # 认证（登录、API Key）
│   │   ├── databases/        # 数据库 CRUD、查询、表管理
│   │   └── users/            # 用户管理
│   ├── dashboard/            # 仪表板页面
│   │   ├── editor/          # SQL 编辑器
│   │   ├── users/           # 用户管理
│   │   ├── api-keys/        # API Key 管理
│   │   ├── api-docs/        # API 文档
│   │   └── realtime-test/   # 实时订阅测试
│   └── login/               # 登录页面
├── lib/
│   ├── auth.ts              # NextAuth 配置
│   ├── api-auth.ts          # API Key 认证
│   ├── db-manager.ts        # 数据库操作封装
│   ├── realtime-server.ts   # WebSocket 服务端
│   └── realtime-client.ts   # WebSocket 客户端
├── prisma/
│   └── schema.prisma        # 数据模型
├── docs/                    # 详细文档
├── examples/                # 使用示例
└── scripts/                 # 工具脚本
```

## 🔌 API 接口

访问 `/dashboard/api-docs` 查看完整的交互式 API 文档。

### 主要端点

**认证**
- `POST /api/auth/signin` - 用户登录
- `GET/POST/DELETE /api/auth/api-key` - API Key 管理

**用户管理**（管理员）
- `GET /api/users` - 用户列表
- `POST /api/users` - 创建用户

**数据库管理**
- `GET /api/databases` - 数据库列表
- `POST /api/databases` - 创建数据库（管理员）
- `GET /api/databases/[id]` - 数据库详情
- `PATCH /api/databases/[id]` - 更新数据库（管理员）
- `DELETE /api/databases/[id]` - 删除数据库（管理员）
- `POST /api/databases/[id]/query` - 执行 SQL
- `GET /api/databases/[id]/tables` - 表列表
- `POST /api/databases/[id]/table-data` - 表数据

所有接口支持 `Authorization: Bearer YOUR_API_KEY` 认证。

## 🚢 生产部署

### 构建运行

```bash
npm run build
npm start
```

### 环境变量

生产环境必须配置：

- `DATABASE_URL` - 主数据库连接
- `NEXTAUTH_SECRET` - 强随机密钥
- `NEXTAUTH_URL` - 生产环境 URL
- `PG_ADMIN_*` - PostgreSQL 管理员凭据

### Docker 部署

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build -t linear .
docker run -p 3000:3000 --env-file .env.local linear
```

## 📝 常用命令

```bash
npm run dev          # 开发服务器
npm run build        # 生产构建
npm start            # 启动生产服务器
npm run db:migrate   # 数据库迁移
npm run db:seed      # 初始化管理员
npm run db:studio    # Prisma Studio
```

## 🔧 故障排除

查看 [TROUBLESHOOTING.md](TROUBLESHOOTING.md) 获取详细帮助。

**常见问题**
- 无法连接数据库 → 检查 PostgreSQL 服务和 `.env.local` 配置
- 创建租户数据库失败 → 确认 `PG_ADMIN_USER` 有 CREATEDB 权限
- 登录失败 → 确认已运行 `npm run db:seed`

## 📚 文档

- [快速开始](QUICKSTART.md)
- [故障排除](TROUBLESHOOTING.md)
- [API Key 使用指南](docs/API_KEY_GUIDE.md)
- [Realtime 使用指南](docs/REALTIME_GUIDE.md)
- [更多示例](examples/)

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

<div align="center">
Built with Next.js & Primer Design System
</div>
