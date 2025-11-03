import { NextResponse } from 'next/server'

const apiDocs = {
  title: 'Linear API 文档',
  version: '1.0.0',
  description: 'Postgres 管理平台 API 文档',
  baseUrl: process.env.NEXTAUTH_URL || 'http://localhost:3000',
  endpoints: {
    authentication: {
      title: '认证',
      endpoints: [
        {
          method: 'POST',
          path: '/api/auth/signin',
          description: '用户登录',
          body: {
            username: 'string',
            password: 'string'
          },
          response: {
            user: {
              id: 'string',
              username: 'string',
              role: 'SUPER_ADMIN | TENANT'
            }
          }
        },
        {
          method: 'GET',
          path: '/api/auth/api-key',
          description: '获取当前用户的 API Key',
          auth: 'required',
          response: {
            apiKey: 'string | null'
          }
        },
        {
          method: 'POST',
          path: '/api/auth/api-key',
          description: '生成或重置 API Key',
          auth: 'required',
          response: {
            apiKey: 'string'
          }
        },
        {
          method: 'DELETE',
          path: '/api/auth/api-key',
          description: '删除 API Key',
          auth: 'required',
          response: {
            success: 'boolean'
          }
        }
      ]
    },
    users: {
      title: '用户管理',
      endpoints: [
        {
          method: 'GET',
          path: '/api/users',
          description: '获取用户列表（仅超级管理员）',
          auth: 'required',
          role: 'SUPER_ADMIN',
          response: [
            {
              id: 'string',
              username: 'string',
              role: 'string',
              createdAt: 'string',
              _count: {
                databases: 'number'
              }
            }
          ]
        },
        {
          method: 'POST',
          path: '/api/users',
          description: '创建新用户（仅超级管理员）',
          auth: 'required',
          role: 'SUPER_ADMIN',
          body: {
            username: 'string',
            password: 'string',
            role: 'SUPER_ADMIN | TENANT'
          },
          response: {
            id: 'string',
            username: 'string',
            role: 'string',
            createdAt: 'string'
          }
        }
      ]
    },
    databases: {
      title: '数据库管理',
      endpoints: [
        {
          method: 'GET',
          path: '/api/databases',
          description: '获取数据库列表',
          auth: 'required',
          response: [
            {
              id: 'string',
              name: 'string',
              host: 'string',
              port: 'number',
              dbName: 'string',
              dbUsername: 'string',
              dbPassword: 'string',
              isActive: 'boolean',
              expiresAt: 'string | null',
              createdAt: 'string',
              user: {
                username: 'string'
              }
            }
          ]
        },
        {
          method: 'POST',
          path: '/api/databases',
          description: '创建新数据库（仅超级管理员）',
          auth: 'required',
          role: 'SUPER_ADMIN',
          body: {
            userId: 'string',
            name: 'string (optional)',
            expiresAt: 'string (optional, ISO date)'
          },
          response: {
            id: 'string',
            name: 'string',
            host: 'string',
            port: 'number',
            dbName: 'string',
            dbUsername: 'string',
            dbPassword: 'string',
            isActive: 'boolean',
            expiresAt: 'string | null',
            createdAt: 'string'
          }
        },
        {
          method: 'GET',
          path: '/api/databases/:id',
          description: '获取数据库详情',
          auth: 'required',
          response: {
            id: 'string',
            name: 'string',
            host: 'string',
            port: 'number',
            dbName: 'string',
            dbUsername: 'string',
            dbPassword: 'string',
            isActive: 'boolean',
            expiresAt: 'string | null',
            createdAt: 'string',
            user: {
              username: 'string'
            }
          }
        },
        {
          method: 'PATCH',
          path: '/api/databases/:id',
          description: '更新数据库状态（仅超级管理员）',
          auth: 'required',
          role: 'SUPER_ADMIN',
          body: {
            isActive: 'boolean (optional)',
            expiresAt: 'string (optional, ISO date)'
          },
          response: {
            id: 'string',
            isActive: 'boolean',
            expiresAt: 'string | null'
          }
        },
        {
          method: 'DELETE',
          path: '/api/databases/:id',
          description: '删除数据库（仅超级管理员）',
          auth: 'required',
          role: 'SUPER_ADMIN',
          response: {
            success: 'boolean'
          }
        },
        {
          method: 'POST',
          path: '/api/databases/:id/query',
          description: '执行 SQL 查询',
          auth: 'required',
          body: {
            query: 'string (SQL statement)'
          },
          response: {
            rows: 'array',
            rowCount: 'number',
            fields: [
              {
                name: 'string',
                dataTypeID: 'number'
              }
            ]
          }
        },
        {
          method: 'GET',
          path: '/api/databases/:id/tables',
          description: '获取数据库表列表',
          auth: 'required',
          response: [
            {
              name: 'string',
              rowCount: 'number',
              columns: [
                {
                  column_name: 'string',
                  data_type: 'string',
                  is_nullable: 'string',
                  column_default: 'string | null'
                }
              ]
            }
          ]
        },
        {
          method: 'POST',
          path: '/api/databases/:id/table-data',
          description: '获取表数据（分页）',
          auth: 'required',
          body: {
            tableName: 'string',
            page: 'number (optional, default: 1)',
            pageSize: 'number (optional, default: 50)'
          },
          response: {
            data: 'array',
            total: 'number',
            page: 'number',
            pageSize: 'number',
            columns: [
              {
                name: 'string',
                type: 'number'
              }
            ]
          }
        }
      ]
    },
    realtime: {
      title: 'Realtime 实时订阅',
      endpoints: [
        {
          method: 'WebSocket',
          path: 'ws://localhost:3000/realtime?apiKey=YOUR_API_KEY',
          description: '建立 WebSocket 连接以订阅数据库表的实时变更',
          auth: 'required (via query parameter)',
          body: {
            event: 'subscribe',
            payload: {
              channel: 'db:DATABASE_ID:TABLE_NAME',
              table: 'TABLE_NAME'
            }
          },
          response: {
            event: 'change',
            payload: {
              type: 'INSERT | UPDATE | DELETE',
              table: 'string',
              schema: 'string',
              commit_timestamp: 'string',
              old: 'object | null',
              new: 'object | null'
            }
          }
        }
      ]
    }
  },
  authentication: {
    type: 'JWT / API Key',
    description: '支持两种认证方式：1) NextAuth.js JWT (通过 Cookie) 2) API Key (通过 Authorization: Bearer YOUR_API_KEY header)'
  },
  roles: {
    SUPER_ADMIN: '超级管理员 - 可以管理所有用户和数据库',
    TENANT: '租户 - 只能访问自己的数据库'
  },
  connectionString: {
    format: 'postgresql://[username]:[password]@[host]:[port]/[database]',
    example: 'postgresql://user_abc123:pass456@localhost:5432/db_1234567890'
  }
}

export async function GET() {
  return NextResponse.json(apiDocs, {
    headers: {
      'Content-Type': 'application/json'
    }
  })
}
