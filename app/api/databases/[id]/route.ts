import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/api-auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request)
  
  if (!user) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  const { id } = await params
  
  // 支持通过 UUID 或 dbName 查找数据库
  const database = await prisma.database.findFirst({
    where: {
      OR: [
        { id: id },
        { dbName: id }
      ]
    },
    include: {
      user: {
        select: {
          username: true
        }
      }
    }
  })

  if (!database) {
    return NextResponse.json({ error: '数据库不存在' }, { status: 404 })
  }

  if (user.role !== 'SUPER_ADMIN' && database.userId !== user.id) {
    return NextResponse.json({ error: '权限不足' }, { status: 403 })
  }

  return NextResponse.json(database)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request)
  
  if (!user || user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: '权限不足' }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { isActive, expiresAt } = body

    const database = await prisma.database.update({
      where: { id },
      data: {
        isActive,
        expiresAt: expiresAt ? new Date(expiresAt) : null
      }
    })

    return NextResponse.json(database)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request)
  
  if (!user || user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: '权限不足' }, { status: 403 })
  }

  try {
    const { id } = await params
    await prisma.database.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
