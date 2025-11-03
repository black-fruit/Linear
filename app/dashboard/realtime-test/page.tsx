'use client'

import { useState, useEffect, useRef } from 'react'
import { Button, TextInput, FormControl, Flash, Label, Select } from '@primer/react'
import { PlayIcon, StopIcon, TrashIcon } from '@primer/octicons-react'
import { createRealtimeClient, RealtimeClient, RealtimeChange } from '@/lib/realtime-client'

interface Database {
  id: string
  name: string
}

interface LogEntry {
  timestamp: string
  type: 'info' | 'success' | 'error' | 'change'
  message: string
  data?: any
}

export default function RealtimeTestPage() {
  const [databases, setDatabases] = useState<Database[]>([])
  const [selectedDb, setSelectedDb] = useState('')
  const [tableName, setTableName] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const clientRef = useRef<RealtimeClient | null>(null)

  useEffect(() => {
    fetchDatabases()
    fetchApiKey()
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

  const fetchApiKey = async () => {
    try {
      const res = await fetch('/api/auth/api-key')
      const data = await res.json()
      if (data.apiKey) {
        setApiKey(data.apiKey)
      }
    } catch (err) {
      console.error('获取 API Key 失败:', err)
    }
  }

  const addLog = (type: LogEntry['type'], message: string, data?: any) => {
    const entry: LogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
      data
    }
    setLogs(prev => [entry, ...prev].slice(0, 100)) // 保留最近100条
  }

  const handleConnect = async () => {
    if (!apiKey) {
      setError('请先生成 API Key')
      return
    }

    if (!selectedDb || !tableName) {
      setError('请选择数据库和输入表名')
      return
    }

    setError('')

    try {
      addLog('info', '正在连接到 Realtime 服务器...')

      const client = createRealtimeClient({ apiKey })
      clientRef.current = client

      await client.connect()
      addLog('success', '✅ 已连接到 Realtime 服务器')

      const channelName = `db:${selectedDb}:${tableName}`
      addLog('info', `订阅频道: ${channelName}`)

      const channel = client.channel(channelName)

      // 监听所有变更
      channel.on('*', (change: RealtimeChange) => {
        addLog('change', `${change.type} 事件`, change)
      })

      // 监听 INSERT
      channel.on('INSERT', (change: RealtimeChange) => {
        addLog('success', `新增记录`, change.new)
      })

      // 监听 UPDATE
      channel.on('UPDATE', (change: RealtimeChange) => {
        addLog('info', `更新记录`, { old: change.old, new: change.new })
      })

      // 监听 DELETE
      channel.on('DELETE', (change: RealtimeChange) => {
        addLog('error', `删除记录`, change.old)
      })

      channel.subscribe((status) => {
        addLog('success', `订阅状态: ${status}`)
        setIsConnected(true)
      })

    } catch (err: any) {
      addLog('error', `连接失败: ${err.message}`)
      setError('连接失败，请检查配置')
    }
  }

  const handleDisconnect = () => {
    if (clientRef.current) {
      clientRef.current.disconnect()
      clientRef.current = null
      setIsConnected(false)
      addLog('info', '已断开连接')
    }
  }

  const clearLogs = () => {
    setLogs([])
  }

  const getLogColor = (type: LogEntry['type']) => {
    switch (type) {
      case 'success':
        return '#1a7f37'
      case 'error':
        return '#d1242f'
      case 'change':
        return '#0969da'
      default:
        return '#656d76'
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
        <h1 style={{ fontSize: '32px', fontWeight: '600', margin: 0 }}>Realtime 测试</h1>
        <p style={{ color: '#656d76', marginTop: '8px', marginBottom: 0 }}>
          实时监听数据库表的变更事件
        </p>
      </div>

      {error && (
        <div style={{ marginBottom: '24px' }}>
          <Flash variant="danger">{error}</Flash>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* 配置面板 */}
        <div style={{ 
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid #d0d7de',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '16px' }}>连接配置</h2>

          <FormControl style={{ marginBottom: '16px' }}>
            <FormControl.Label>API Key</FormControl.Label>
            <TextInput
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk_..."
              block
              disabled={isConnected}
              style={{ fontFamily: 'monospace' }}
            />
            <FormControl.Caption>
              {apiKey ? '已获取 API Key' : '请先在 API Keys 页面生成'}
            </FormControl.Caption>
          </FormControl>

          <FormControl style={{ marginBottom: '16px' }}>
            <FormControl.Label>数据库</FormControl.Label>
            <Select
              value={selectedDb}
              onChange={(e) => setSelectedDb(e.target.value)}
              block
              disabled={isConnected || loading}
            >
              <Select.Option value="">选择数据库</Select.Option>
              {databases.map(db => (
                <Select.Option key={db.id} value={db.id}>
                  {db.name}
                </Select.Option>
              ))}
            </Select>
          </FormControl>

          <FormControl style={{ marginBottom: '24px' }}>
            <FormControl.Label>表名</FormControl.Label>
            <TextInput
              value={tableName}
              onChange={(e) => setTableName(e.target.value)}
              placeholder="users"
              block
              disabled={isConnected}
            />
            <FormControl.Caption>
              要监听的表名称
            </FormControl.Caption>
          </FormControl>

          <div style={{ display: 'flex', gap: '8px' }}>
            {!isConnected ? (
              <Button
                leadingVisual={PlayIcon}
                onClick={handleConnect}
                variant="primary"
                disabled={!apiKey || !selectedDb || !tableName}
              >
                连接并订阅
              </Button>
            ) : (
              <Button
                leadingVisual={StopIcon}
                onClick={handleDisconnect}
                variant="danger"
              >
                断开连接
              </Button>
            )}
          </div>

          {isConnected && (
            <div style={{ 
              marginTop: '16px',
              padding: '12px',
              backgroundColor: '#dafbe1',
              border: '1px solid #1a7f37',
              borderRadius: '6px',
              color: '#1a7f37'
            }}>
              ✅ 已连接并订阅 {tableName}
            </div>
          )}
        </div>

        {/* 日志面板 */}
        <div style={{ 
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid #d0d7de',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', margin: 0 }}>事件日志</h2>
            <Button
              size="small"
              leadingVisual={TrashIcon}
              onClick={clearLogs}
            >
              清空
            </Button>
          </div>

          <div style={{ 
            height: '500px',
            overflowY: 'auto',
            backgroundColor: '#f6f8fa',
            borderRadius: '6px',
            padding: '12px',
            fontFamily: 'monospace',
            fontSize: '12px'
          }}>
            {logs.length === 0 ? (
              <div style={{ color: '#656d76', textAlign: 'center', padding: '20px' }}>
                暂无日志
              </div>
            ) : (
              logs.map((log, index) => (
                <div
                  key={index}
                  style={{
                    marginBottom: '8px',
                    padding: '8px',
                    backgroundColor: '#ffffff',
                    borderRadius: '4px',
                    borderLeft: `3px solid ${getLogColor(log.type)}`
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ color: getLogColor(log.type), fontWeight: '600' }}>
                      {log.type.toUpperCase()}
                    </span>
                    <span style={{ color: '#656d76' }}>{log.timestamp}</span>
                  </div>
                  <div style={{ color: '#24292f' }}>{log.message}</div>
                  {log.data && (
                    <pre style={{ 
                      marginTop: '8px',
                      padding: '8px',
                      backgroundColor: '#f6f8fa',
                      borderRadius: '4px',
                      overflow: 'auto',
                      maxHeight: '200px'
                    }}>
                      {JSON.stringify(log.data, null, 2)}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 使用说明 */}
      <div style={{ 
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        padding: '24px',
        marginTop: '24px',
        border: '1px solid #d0d7de',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '16px' }}>使用说明</h2>
        
        <div style={{ color: '#656d76', lineHeight: '1.6' }}>
          <p><strong>1. 准备工作：</strong></p>
          <ul style={{ marginLeft: '20px', marginBottom: '16px' }}>
            <li>确保已在 API Keys 页面生成 API Key</li>
            <li>选择要监听的数据库和表</li>
            <li>确保表已存在于数据库中</li>
          </ul>

          <p><strong>2. 测试步骤：</strong></p>
          <ul style={{ marginLeft: '20px', marginBottom: '16px' }}>
            <li>点击"连接并订阅"按钮</li>
            <li>在数据库编辑器或其他工具中对表进行 INSERT/UPDATE/DELETE 操作</li>
            <li>观察右侧日志面板的实时变更事件</li>
          </ul>

          <p><strong>3. 支持的事件类型：</strong></p>
          <ul style={{ marginLeft: '20px', marginBottom: '16px' }}>
            <li><strong>INSERT</strong> - 新增记录</li>
            <li><strong>UPDATE</strong> - 更新记录</li>
            <li><strong>DELETE</strong> - 删除记录</li>
          </ul>

          <p><strong>4. 示例 SQL 操作：</strong></p>
          <div style={{ 
            backgroundColor: '#f6f8fa', 
            padding: '16px', 
            borderRadius: '6px', 
            fontFamily: 'monospace',
            fontSize: '14px',
            marginTop: '8px'
          }}>
            {`-- 创建测试表
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100),
  email VARCHAR(100)
);

-- 插入数据（会触发 INSERT 事件）
INSERT INTO users (name, email) VALUES ('张三', 'zhang@example.com');

-- 更新数据（会触发 UPDATE 事件）
UPDATE users SET name = '李四' WHERE id = 1;

-- 删除数据（会触发 DELETE 事件）
DELETE FROM users WHERE id = 1;`}
          </div>
        </div>
      </div>
    </div>
  )
}
