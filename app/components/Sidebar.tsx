'use client'

import { useState } from 'react'
import { NavList, IconButton } from '@primer/react'
import { DatabaseIcon, PeopleIcon, SignOutIcon, BookIcon, SidebarCollapseIcon, SidebarExpandIcon, KeyIcon, ZapIcon } from '@primer/octicons-react'
import { signOut } from 'next-auth/react'
import { usePathname, useRouter } from 'next/navigation'

interface SidebarProps {
  role: string
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)

  const handleSignOut = async () => {
    await signOut({ redirect: false })
    router.push('/login')
  }

  return (
    <div
      style={{
        width: collapsed ? '60px' : '260px',
        height: '100vh',
        backgroundColor: '#ffffff',
        borderRight: '1px solid #d0d7de',
        display: 'flex',
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
        left: 0,
        overflow: 'hidden',
        transition: 'width 0.2s ease'
      }}
    >
      <div style={{ 
        padding: collapsed ? '16px 8px' : '24px', 
        borderBottom: '1px solid #d0d7de',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        {!collapsed && (
          <div>
            <div style={{ fontSize: '20px', fontWeight: 'bold' }}>Linear</div>
            <div style={{ fontSize: '14px', color: '#656d76', marginTop: '4px' }}>
              Postgres 管理平台
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '6px'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f6f8fa'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
        >
          {collapsed ? <SidebarExpandIcon size={16} /> : <SidebarCollapseIcon size={16} />}
        </button>
      </div>

      <div style={{ flex: 1, padding: '8px', overflowY: 'auto' }}>
        <NavList>
          <NavList.Item
            href="/dashboard"
            aria-current={pathname === '/dashboard' ? 'page' : undefined}
          >
            <NavList.LeadingVisual>
              <DatabaseIcon />
            </NavList.LeadingVisual>
            {!collapsed && '数据库'}
          </NavList.Item>

          {role === 'SUPER_ADMIN' && (
            <NavList.Item
              href="/dashboard/users"
              aria-current={pathname === '/dashboard/users' ? 'page' : undefined}
            >
              <NavList.LeadingVisual>
                <PeopleIcon />
              </NavList.LeadingVisual>
              {!collapsed && '用户管理'}
            </NavList.Item>
          )}

          <NavList.Item
            href="/dashboard/api-docs"
            aria-current={pathname === '/dashboard/api-docs' ? 'page' : undefined}
          >
            <NavList.LeadingVisual>
              <BookIcon />
            </NavList.LeadingVisual>
            {!collapsed && 'API 文档'}
          </NavList.Item>

          <NavList.Item
            href="/dashboard/api-keys"
            aria-current={pathname === '/dashboard/api-keys' ? 'page' : undefined}
          >
            <NavList.LeadingVisual>
              <KeyIcon />
            </NavList.LeadingVisual>
            {!collapsed && 'API Keys'}
          </NavList.Item>

          <NavList.Item
            href="/dashboard/realtime-test"
            aria-current={pathname === '/dashboard/realtime-test' ? 'page' : undefined}
          >
            <NavList.LeadingVisual>
              <ZapIcon />
            </NavList.LeadingVisual>
            {!collapsed && 'Realtime 测试'}
          </NavList.Item>
        </NavList>
      </div>

      <div style={{ padding: '8px', borderTop: '1px solid #d0d7de' }}>
        <NavList>
          <NavList.Item onClick={handleSignOut}>
            <NavList.LeadingVisual>
              <SignOutIcon />
            </NavList.LeadingVisual>
            {!collapsed && '退出登录'}
          </NavList.Item>
        </NavList>
      </div>
    </div>
  )
}
