import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateApiKey } from '@/lib/api-key'
import { getAuthUser } from '@/lib/api-auth'

/**
 * GET - 获取当前用户的 API Key
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request)

    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      select: { apiKey: true }
    })

    return NextResponse.json({ apiKey: userData?.apiKey || null })
  } catch (error) {
    console.error('获取 API Key 失败:', error)
    return NextResponse.json({ error: '获取 API Key 失败' }, { status: 500 })
  }
}

/**
 * POST - 生成或重置 API Key
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request)

    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    const newApiKey = generateApiKey()

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { apiKey: newApiKey },
      select: { apiKey: true }
    })

    return NextResponse.json({ apiKey: updatedUser.apiKey })
  } catch (error) {
    console.error('生成 API Key 失败:', error)
    return NextResponse.json({ error: '生成 API Key 失败' }, { status: 500 })
  }
}

/**
 * DELETE - 删除 API Key
 */
export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthUser(request)

    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { apiKey: null }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除 API Key 失败:', error)
    return NextResponse.json({ error: '删除 API Key 失败' }, { status: 500 })
  }
}
