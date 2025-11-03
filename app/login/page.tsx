'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { TextInput, Button } from '@primer/react'

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await signIn('credentials', {
        username,
        password,
        redirect: false
      })

      if (result?.error) {
        setError('用户名或密码错误')
      } else {
        router.push('/dashboard')
        router.refresh()
      }
    } catch (err) {
      setError('登录失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: '#f6f8fa'
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: '400px',
          padding: '32px',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #d0d7de',
          boxShadow: '0 8px 24px rgba(140,149,159,0.2)'
        }}
      >
        <h1 style={{
          marginBottom: '8px',
          textAlign: 'center',
          fontSize: '32px',
          fontWeight: '600'
        }}>
          Linear
        </h1>
        <p style={{
          marginBottom: '24px',
          color: '#656d76',
          textAlign: 'center',
          fontSize: '14px'
        }}>
          Postgres 管理平台
        </p>

        {error && (
          <div style={{
            marginBottom: '16px',
            padding: '12px',
            backgroundColor: '#ffebe9',
            border: '1px solid #ff8182',
            borderRadius: '6px',
            color: '#d1242f',
            fontSize: '14px'
          }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: '16px' }}>
          <TextInput
            placeholder="用户名"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            block
            size="large"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <TextInput
            type="password"
            placeholder="密码"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            block
            size="large"
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          block
          size="large"
          disabled={loading}
        >
          {loading ? '登录中...' : '登录'}
        </Button>
      </form>
    </div>
  )
}
