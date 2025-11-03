'use client'

import { useEffect, useState } from 'react'
import { Button, Dialog, TextInput, FormControl, Flash, ActionMenu, ActionList } from '@primer/react'
import { PlusIcon, ShieldLockIcon, PersonIcon, TriangleDownIcon } from '@primer/octicons-react'
import { nanoid } from 'nanoid'

interface User {
  id: string
  username: string
  role: string
  createdAt: string
  _count: {
    databases: number
  }
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showDbDialog, setShowDbDialog] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('TENANT')
  const [dbName, setDbName] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users')
      const data = await res.json()
      setUsers(data)
    } catch (err) {
      setError('加载用户列表失败')
    } finally {
      setLoading(false)
    }
  }

  const createUser = async () => {
    setError('')
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role })
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.error)
        return
      }

      setShowCreateDialog(false)
      setUsername('')
      setPassword('')
      setRole('TENANT')
      fetchUsers()
    } catch (err) {
      setError('创建用户失败')
    }
  }

  const createDatabase = async () => {
    if (!selectedUser) return
    
    setError('')
    try {
      const res = await fetch('/api/databases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.id,
          name: dbName || undefined,
          expiresAt: expiresAt || undefined
        })
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.error)
        return
      }

      setShowDbDialog(false)
      setDbName('')
      setExpiresAt('')
      fetchUsers()
    } catch (err) {
      setError('创建数据库失败')
    }
  }

  const generatePassword = () => {
    setPassword(nanoid(16))
  }

  return (
    <div style={{ padding: '32px', maxWidth: '1400px' }}>
      <div style={{ 
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: '600', margin: 0 }}>用户管理</h1>
          <p style={{ color: '#656d76', marginTop: '8px', marginBottom: 0 }}>
            创建和管理租户账号
          </p>
        </div>
        <Button leadingVisual={PlusIcon} onClick={() => setShowCreateDialog(true)}>
          创建用户
        </Button>
      </div>

      {error && (
        <div style={{ marginBottom: '24px' }}>
          <Flash variant="danger">{error}</Flash>
        </div>
      )}

      {loading ? (
        <div style={{ 
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          padding: '48px',
          textAlign: 'center',
          border: '1px solid #d0d7de'
        }}>
          加载中...
        </div>
      ) : (
        <div style={{ 
          backgroundColor: '#ffffff',
          border: '1px solid #d0d7de', 
          borderRadius: '12px', 
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ backgroundColor: '#f6f8fa' }}>
              <tr>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>用户名</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>角色</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>数据库数量</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>创建时间</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id} style={{ borderBottom: '1px solid #d0d7de' }}>
                  <td style={{ padding: '12px' }}>{user.username}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {user.role === 'SUPER_ADMIN' ? (
                        <>
                          <ShieldLockIcon size={16} fill="#0969da" />
                          <span>超级管理员</span>
                        </>
                      ) : (
                        <>
                          <PersonIcon size={16} fill="#656d76" />
                          <span>租户</span>
                        </>
                      )}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>{user._count.databases}</td>
                  <td style={{ padding: '12px' }}>
                    {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                  </td>
                  <td style={{ padding: '12px' }}>
                    {user.role === 'TENANT' && (
                      <Button size="small" onClick={() => {
                        setSelectedUser(user)
                        setShowDbDialog(true)
                      }}>
                        分配数据库
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreateDialog && (
        <Dialog title="创建用户" onClose={() => setShowCreateDialog(false)}>
          <div style={{ padding: '24px' }}>
            <FormControl style={{ marginBottom: '24px' }}>
              <FormControl.Label>用户名</FormControl.Label>
              <TextInput
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                block
              />
            </FormControl>

            <FormControl style={{ marginBottom: '24px' }}>
              <FormControl.Label>密码</FormControl.Label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <TextInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  block
                />
                <Button onClick={generatePassword}>生成</Button>
              </div>
            </FormControl>

            <FormControl style={{ marginBottom: '24px' }}>
              <FormControl.Label>角色</FormControl.Label>
              <ActionMenu>
                <ActionMenu.Button 
                  block
                >
                  {role === 'SUPER_ADMIN' ? '超级管理员' : '租户'}
                </ActionMenu.Button>
                <ActionMenu.Overlay width="medium">
                  <ActionList>
                    <ActionList.Item onSelect={() => setRole('TENANT')}>
                      租户
                    </ActionList.Item>
                    <ActionList.Item onSelect={() => setRole('SUPER_ADMIN')}>
                      超级管理员
                    </ActionList.Item>
                  </ActionList>
                </ActionMenu.Overlay>
              </ActionMenu>
            </FormControl>

            <Button onClick={createUser} variant="primary">创建</Button>
          </div>
        </Dialog>
      )}

      {showDbDialog && selectedUser && (
        <Dialog title={`为 ${selectedUser.username} 分配数据库`} onClose={() => setShowDbDialog(false)}>
          <div style={{ padding: '24px' }}>
            <FormControl style={{ marginBottom: '24px' }}>
              <FormControl.Label>数据库名称（可选）</FormControl.Label>
              <TextInput
                value={dbName}
                onChange={(e) => setDbName(e.target.value)}
                placeholder="留空自动生成"
                block
              />
            </FormControl>

            <FormControl style={{ marginBottom: '24px' }}>
              <FormControl.Label>过期时间（可选）</FormControl.Label>
              <TextInput
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                block
              />
            </FormControl>

            <Button onClick={createDatabase} variant="primary">创建数据库</Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
