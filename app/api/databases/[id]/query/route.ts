import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { executeQuery, buildConnectionString } from '@/lib/db-manager'
import { getAuthUser } from '@/lib/api-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request)
  
  if (!user) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  try {
    const { id } = await params
    
    // 支持通过 UUID 或 dbName 查找数据库
    const database = await prisma.database.findFirst({
      where: {
        OR: [
          { id: id },
          { dbName: id }
        ]
      }
    })

    if (!database) {
      return NextResponse.json({ error: '数据库不存在' }, { status: 404 })
    }

    if (user.role !== 'SUPER_ADMIN' && database.userId !== user.id) {
      return NextResponse.json({ error: '权限不足' }, { status: 403 })
    }

    if (!database.isActive) {
      return NextResponse.json({ error: '数据库已禁用' }, { status: 403 })
    }

    if (database.expiresAt && new Date(database.expiresAt) < new Date()) {
      return NextResponse.json({ error: '数据库已过期' }, { status: 403 })
    }

    const body = await request.json()
    const { query } = body

    const connectionString = buildConnectionString(
      database.host,
      database.port,
      database.dbName,
      database.dbUsername,
      database.dbPassword
    )

    const result = await executeQuery(connectionString, query)

    return NextResponse.json({
      rows: result.rows,
      rowCount: result.rowCount,
      fields: result.fields.map(f => ({ name: f.name, dataTypeID: f.dataTypeID }))
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
