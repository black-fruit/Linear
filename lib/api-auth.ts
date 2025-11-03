import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from './auth'

export interface AuthUser {
  id: string
  role: string
  username: string
}

/**
 * 从请求中获取用户信息（支持 Session 和 API Key）
 */
export async function getAuthUser(request?: NextRequest): Promise<AuthUser | null> {
  // 首先检查是否通过 API Key 认证（由 middleware 设置）
  if (request) {
    const userId = request.headers.get('x-user-id')
    const userRole = request.headers.get('x-user-role')
    const username = request.headers.get('x-user-username')
    
    if (userId && userRole && username) {
      console.log('✅ getAuthUser: Found user from middleware headers:', username)
      return {
        id: userId,
        role: userRole,
        username: username,
      }
    }
    
    // 如果 middleware 没有设置头，直接验证 API Key
    const authHeader = request.headers.get('authorization')
    if (authHeader?.startsWith('Bearer ')) {
      const apiKey = authHeader.substring(7)
      console.log('🔑 getAuthUser: Validating API Key directly:', apiKey.substring(0, 10) + '...')
      
      // 动态导入以避免循环依赖
      const { validateApiKey } = await import('./api-key')
      const user = await validateApiKey(apiKey)
      
      if (user) {
        console.log('✅ getAuthUser: API Key validated:', user.username)
        return {
          id: user.id,
          role: user.role,
          username: user.username,
        }
      }
    }
  }
  
  // 否则检查 session
  const session = await getServerSession(authOptions)
  
  if (session?.user) {
    console.log('✅ getAuthUser: Found user from session:', session.user.username)
    return {
      id: session.user.id,
      role: session.user.role,
      username: session.user.username,
    }
  }
  
  console.log('❌ getAuthUser: No authentication found')
  return null
}
