import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createDatabase, createDatabaseUser, generateCredentials } from '@/lib/db-manager'
import { getAuthUser } from '@/lib/api-auth'

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request)
  
  if (!user) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  const where = user.role === 'SUPER_ADMIN' 
    ? {} 
    : { userId: user.id }

  const databases = await prisma.database.findMany({
    where,
    include: {
      user: {
        select: {
          username: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  })

  return NextResponse.json(databases)
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request)
  
  if (!user || user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: '权限不足' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { userId, expiresAt, name } = body

    const dbName = name || `db_${Date.now()}`
    const { username, password } = generateCredentials()

    await createDatabase(dbName)
    await createDatabaseUser(username, password, dbName)

    const database = await prisma.database.create({
      data: {
        name: dbName,
        host: process.env.PG_ADMIN_HOST!,
        port: parseInt(process.env.PG_ADMIN_PORT || '5432'),
        dbName,
        dbUsername: username,
        dbPassword: password,
        userId,
        expiresAt: expiresAt ? new Date(expiresAt) : null
      },
      include: {
        user: {
          select: {
            username: true
          }
        }
      }
    })

    return NextResponse.json(database)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
