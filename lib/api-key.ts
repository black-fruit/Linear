import crypto from 'crypto'
import { prisma } from './prisma'

/**
 * 生成一个新的 API Key
 */
export function generateApiKey(): string {
  return `sk_${crypto.randomBytes(32).toString('hex')}`
}

/**
 * 验证 API Key 并返回用户信息
 */
export async function validateApiKey(apiKey: string) {
  if (!apiKey || !apiKey.startsWith('sk_')) {
    console.log('❌ Invalid API Key format:', apiKey?.substring(0, 10))
    return null
  }

  try {
    const user = await prisma.user.findUnique({
      where: { apiKey },
      select: {
        id: true,
        username: true,
        role: true,
      }
    })

    if (user) {
      console.log('✅ API Key validated for user:', user.username)
    } else {
      console.log('❌ API Key not found in database:', apiKey.substring(0, 10) + '...')
    }

    return user
  } catch (error) {
    console.error('❌ Database error during API Key validation:', error)
    return null
  }
}
