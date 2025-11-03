'use client'

import { useEffect, useState } from 'react'
import { Button, Dialog, TextInput, FormControl, Flash, Label, Textarea, IconButton } from '@primer/react'
import { CheckCircleIcon, XCircleIcon } from '@primer/octicons-react'
import { useSession } from 'next-auth/react'

interface Database {
  id: string
  name: string
  host: string
  port: number
  dbName: string
  dbUsername: string
  dbPassword: string
  isActive: boolean
  expiresAt: string | null
  createdAt: string
  user: {
    username: string
  }
}

export default function DashboardPage() {
  const { data: session } = useSession()
  const [databases, setDatabases] = useState<Database[]>([])
  const [loading, setLoading] = useState(true)
  const [showQueryDialog, setShowQueryDialog] = useState(false)
  const [selectedDb, setSelectedDb] = useState<Database | null>(null)
  const [query, setQuery] = useState('')
  const [queryResult, setQueryResult] = useState<any>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchDatabases()
  }, [])

  const fetchDatabases = async () => {
    try {
      const res = await fetch('/api/databases')
      const data = await res.json()
      setDatabases(data)
    } catch (err) {
      setError('加载数据库列表失败')
    } finally {
      setLoading(false)
    }
  }

  const executeQuery = async () => {
    if (!selectedDb) return
    
    setError('')
    setQueryResult(null)
    
    try {
      const res = await fetch(`/api/databases/${selectedDb.id}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        setError(data.error)
      } else {
        setQueryResult(data)
      }
    } catch (err) {
      setError('查询执行失败')
    }
  }

  const getConnectionString = (db: Database) => {
    return `postgresql://${db.dbUsername}:${db.dbPassword}@${db.host}:${db.port}/${db.dbName}`
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  return (
    <div style={{ padding: '32px', maxWidth: '1400px' }}>
      <div style={{ 
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <h1 style={{ fontSize: '32px', fontWeight: '600', margin: 0 }}>数据库列表</h1>
        <p style={{ color: '#656d76', marginTop: '8px', marginBottom: 0 }}>
          管理和查询您的 PostgreSQL 数据库
        </p>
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
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>数据库名称</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>所属用户</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>状态</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>过期时间</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {databases.map(db => (
                <tr key={db.id} style={{ borderBottom: '1px solid #d0d7de' }}>
                  <td style={{ padding: '12px' }}>{db.name}</td>
                  <td style={{ padding: '12px' }}>{db.user.username}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {db.isActive ? (
                        <>
                          <CheckCircleIcon size={16} fill="#1a7f37" />
                          <span>活跃</span>
                        </>
                      ) : (
                        <>
                          <XCircleIcon size={16} fill="#d1242f" />
                          <span>已禁用</span>
                        </>
                      )}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    {db.expiresAt ? new Date(db.expiresAt).toLocaleDateString('zh-CN') : '永久'}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <Button 
                        size="small" 
                        variant="primary"
                        onClick={() => window.location.href = `/dashboard/editor/${db.id}`}
                      >
                        编辑器
                      </Button>
                      <Button size="small" onClick={() => {
                        setSelectedDb(db)
                        setShowQueryDialog(true)
                      }}>
                        查询
                      </Button>

                      <Button size="small" onClick={() => copyToClipboard(getConnectionString(db))}>
                        复制连接
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showQueryDialog && selectedDb && (
        <Dialog
          title={`SQL 查询 - ${selectedDb.name}`}
          onClose={() => {
            setShowQueryDialog(false)
            setQuery('')
            setQueryResult(null)
            setError('')
          }}
          width="xlarge"
        >
          <div style={{ padding: '24px' }}>
            <FormControl>
              <FormControl.Label>SQL 语句</FormControl.Label>
              <Textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                rows={6}
                placeholder="输入 SQL 查询语句..."
                block
                style={{ fontFamily: 'monospace' }}
              />
            </FormControl>

            <div style={{ marginTop: '16px' }}>
              <Button onClick={executeQuery}>执行查询</Button>
            </div>

            {error && <Flash variant="danger" style={{ marginTop: '24px' }}>{error}</Flash>}

            {queryResult && (
              <div style={{ marginTop: '24px' }}>
                <Label>查询结果 ({queryResult.rowCount} 行)</Label>
                <div style={{ marginTop: '16px', overflow: 'auto', maxHeight: '400px' }}>
                  <pre style={{ fontSize: '12px', backgroundColor: '#f6f8fa', padding: '16px', borderRadius: '6px' }}>
                    {JSON.stringify(queryResult.rows, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  )
}
