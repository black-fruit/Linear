import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { validateApiKey } from './lib/api-key'

export async function middleware(request: NextRequest) {
  // 检查是否是 API 请求
  if (request.nextUrl.pathname.startsWith('/api/')) {
    // 排除不需要认证的路由
    const publicApiRoutes = ['/api/auth', '/api/docs']
    const isPublicRoute = publicApiRoutes.some(route =>
      request.nextUrl.pathname.startsWith(route)
    )

    if (isPublicRoute) {
      return NextResponse.next()
    }

    // 检查 Authorization header 中的 API Key
    const authHeader = request.headers.get('authorization')

    if (authHeader?.startsWith('Bearer ')) {
      const apiKey = authHeader.substring(7)

      try {
        const user = await validateApiKey(apiKey)

        if (user) {
          // API Key 有效，添加用户信息到请求头
          const response = NextResponse.next()
          response.headers.set('x-user-id', user.id)
          response.headers.set('x-user-role', user.role)
          response.headers.set('x-user-username', user.username)

          // 同时设置到请求头（用于 API 路由）
          const requestHeaders = new Headers(request.headers)
          requestHeaders.set('x-user-id', user.id)
          requestHeaders.set('x-user-role', user.role)
          requestHeaders.set('x-user-username', user.username)

          console.log('✅ Middleware: Set user headers for', user.username)

          return NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          })
        } else {
          console.log('❌ Middleware: API Key validation failed')
        }
      } catch (error) {
        console.error('❌ Middleware: API Key validation error:', error)
      }
    }

    // API 路由不需要 session 检查，由各自路由处理
    return NextResponse.next()
  }

  // Dashboard 路由需要 session
  const token = await getToken({ req: request })

  if (!token && request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/api/:path*']
}
