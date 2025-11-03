'use client'

import { useState, useEffect } from 'react'
import { Button, Dialog, TextInput, FormControl, Flash, Label, Textarea } from '@primer/react'
import { KeyIcon, EyeIcon, EyeClosedIcon, CopyIcon, TrashIcon, PlusIcon } from '@primer/octicons-react'

export default function ApiKeysPage() {
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'generate' | 'delete'>('generate')

  useEffect(() => {
    fetchApiKey()
  }, [])

  const fetchApiKey = async () => {
    try {
      const res = await fetch('/api/auth/api-key')
      const data = await res.json()
      
      if (!res.ok) {
        setError(data.error)
        return
      }
      
      setApiKey(data.apiKey)
    } catch (error) {
      setError('获取 API Key 失败')
    } finally {
      setLoading(false)
    }
  }

  const generateApiKey = async () => {
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/api-key', { method: 'POST' })
      const data = await res.json()
      
      if (!res.ok) {
        setError(data.error)
        return
      }
      
      setApiKey(data.apiKey)
      setShowKey(true)
    } catch (error) {
      setError('生成 API Key 失败')
    } finally {
      setLoading(false)
      setShowConfirmDialog(false)
    }
  }

  const deleteApiKey = async () => {
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/api-key', { method: 'DELETE' })
      
      if (!res.ok) {
        const data = await res.json()
        setError(data.error)
        return
      }
      
      setApiKey(null)
      setShowKey(false)
    } catch (error) {
      setError('删除 API Key 失败')
    } finally {
      setLoading(false)
      setShowConfirmDialog(false)
    }
  }

  const copyToClipboard = () => {
    if (apiKey) {
      navigator.clipboard.writeText(apiKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const maskApiKey = (key: string) => {
    if (key.length <= 12) return key
    return `${key.substring(0, 8)}...${key.substring(key.length - 4)}`
  }

  const handleConfirmAction = () => {
    if (confirmAction === 'generate') {
      generateApiKey()
    } else {
      deleteApiKey()
    }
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
        <h1 style={{ fontSize: '32px', fontWeight: '600', margin: 0 }}>API Keys</h1>
        <p style={{ color: '#656d76', marginTop: '8px', marginBottom: 0 }}>
          管理您的 API 访问密钥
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
        <>
          <div style={{ 
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px',
            border: '1px solid #d0d7de',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '16px' }}>关于 API Keys</h2>
            <p style={{ color: '#656d76', marginBottom: '16px' }}>
              API Key 允许您通过 HTTP 请求访问系统 API，无需登录。使用时在请求头中添加：
            </p>
            <div style={{ 
              backgroundColor: '#f6f8fa', 
              padding: '16px', 
              borderRadius: '6px', 
              fontFamily: 'monospace',
              fontSize: '14px',
              marginBottom: '16px'
            }}>
              Authorization: Bearer YOUR_API_KEY
            </div>
            <p style={{ color: '#656d76' }}>
              API Key 拥有与您账户相同的权限。请妥善保管，不要分享给他人。
            </p>
          </div>

          <div style={{ 
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px',
            border: '1px solid #d0d7de',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '16px' }}>您的 API Key</h2>
            
            {apiKey ? (
              <div>
                <FormControl style={{ marginBottom: '16px' }}>
                  <FormControl.Label>当前 API Key</FormControl.Label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <TextInput
                      type={showKey ? 'text' : 'password'}
                      value={showKey ? apiKey : maskApiKey(apiKey)}
                      readOnly
                      block
                      style={{ fontFamily: 'monospace' }}
                    />
                    <Button
                      leadingVisual={showKey ? EyeClosedIcon : EyeIcon}
                      onClick={() => setShowKey(!showKey)}
                    >
                      {showKey ? '隐藏' : '显示'}
                    </Button>
                    <Button
                      leadingVisual={CopyIcon}
                      onClick={copyToClipboard}
                      variant="primary"
                    >
                      {copied ? '已复制!' : '复制'}
                    </Button>
                  </div>
                </FormControl>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button
                    onClick={() => {
                      setConfirmAction('generate')
                      setShowConfirmDialog(true)
                    }}
                    disabled={loading}
                  >
                    重新生成
                  </Button>
                  <Button
                    leadingVisual={TrashIcon}
                    onClick={() => {
                      setConfirmAction('delete')
                      setShowConfirmDialog(true)
                    }}
                    disabled={loading}
                    variant="danger"
                  >
                    删除
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ color: '#656d76', marginBottom: '16px' }}>
                  您还没有 API Key。点击下方按钮生成一个。
                </p>
                <Button
                  leadingVisual={PlusIcon}
                  onClick={() => {
                    setConfirmAction('generate')
                    setShowConfirmDialog(true)
                  }}
                  disabled={loading}
                  variant="primary"
                >
                  生成 API Key
                </Button>
              </div>
            )}
          </div>

          <div style={{ 
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '24px',
            border: '1px solid #d0d7de',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '16px' }}>使用示例</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <Label>获取数据库列表</Label>
                <div style={{ 
                  backgroundColor: '#f6f8fa', 
                  padding: '16px', 
                  borderRadius: '6px', 
                  fontFamily: 'monospace',
                  fontSize: '14px',
                  marginTop: '8px',
                  overflow: 'auto'
                }}>
{`curl -X GET https://your-domain.com/api/databases \\
  -H "Authorization: Bearer YOUR_API_KEY"`}
                </div>
              </div>
              
              <div>
                <Label>执行 SQL 查询</Label>
                <div style={{ 
                  backgroundColor: '#f6f8fa', 
                  padding: '16px', 
                  borderRadius: '6px', 
                  fontFamily: 'monospace',
                  fontSize: '14px',
                  marginTop: '8px',
                  overflow: 'auto'
                }}>
{`curl -X POST https://your-domain.com/api/databases/DB_ID/query \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"query": "SELECT * FROM users LIMIT 10"}'`}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {showConfirmDialog && (
        <Dialog
          title={confirmAction === 'generate' ? '生成 API Key' : '删除 API Key'}
          onClose={() => setShowConfirmDialog(false)}
        >
          <div style={{ padding: '24px' }}>
            <p style={{ marginBottom: '24px' }}>
              {confirmAction === 'generate' 
                ? apiKey 
                  ? '确定要重新生成 API Key 吗？旧的 Key 将立即失效。'
                  : '确定要生成新的 API Key 吗？'
                : '确定要删除 API Key 吗？删除后将无法通过 API 访问系统。'
              }
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <Button onClick={() => setShowConfirmDialog(false)}>
                取消
              </Button>
              <Button
                onClick={handleConfirmAction}
                variant={confirmAction === 'delete' ? 'danger' : 'primary'}
                disabled={loading}
              >
                {confirmAction === 'generate' ? '生成' : '删除'}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  )
}
