import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { executeQuery, buildConnectionString } from '@/lib/db-manager'
import { getAuthUser } from '@/lib/api-auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 调试：检查请求头
  console.log('📥 Tables API: Checking headers...')
  console.log('  x-user-id:', request.headers.get('x-user-id'))
  console.log('  x-user-role:', request.headers.get('x-user-role'))
  console.log('  x-user-username:', request.headers.get('x-user-username'))
  console.log('  authorization:', request.headers.get('authorization')?.substring(0, 20))
  
  const user = await getAuthUser(request)
  
  console.log('👤 Tables API: User from getAuthUser:', user)
  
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

    const connectionString = buildConnectionString(
      database.host,
      database.port,
      database.dbName,
      database.dbUsername,
      database.dbPassword
    )

    // 获取所有表
    const tablesResult = await executeQuery(
      connectionString,
      `SELECT table_name 
       FROM information_schema.tables 
       WHERE table_schema = 'public' 
       AND table_type = 'BASE TABLE'
       ORDER BY table_name`
    )

    const tables = await Promise.all(
      tablesResult.rows.map(async (table: any) => {
        // 获取行数
        const countResult = await executeQuery(
          connectionString,
          `SELECT COUNT(*) as count FROM "${table.table_name}"`
        )
        
        // 获取列信息
        const columnsResult = await executeQuery(
          connectionString,
          `SELECT column_name, data_type, is_nullable, column_default
           FROM information_schema.columns
           WHERE table_name = '${table.table_name}'
           ORDER BY ordinal_position`
        )

        return {
          name: table.table_name,
          rowCount: parseInt(countResult.rows[0].count),
          columns: columnsResult.rows
        }
      })
    )

    return NextResponse.json(tables)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
