'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lock } from 'lucide-react'
import Link from 'next/link'

const API_URL = process.env.NEXT_PUBLIC_API_URL

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!username || !password) { setError('Please fill in all fields'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${API_URL}/token/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      if (!res.ok) throw new Error('Invalid credentials')
      const data = await res.json()
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)
      router.push('/dashboard')
    } catch {
      setError('Invalid username or password')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit()
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: 'transparent',
    border: 'none',
    borderBottom: '1px solid #2a2a38',
    color: '#e8e8f0',
    padding: '8px 0',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 200ms',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '11px',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: '#6b6b80',
    marginBottom: '6px',
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0a0f; }
        input:focus { border-bottom-color: #4f8ef7 !important; }
        select option { background: #111118; }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }
      `}</style>

      <div style={{
        minHeight: '100vh',
        background: '#0a0a0f',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{
          width: '400px',
          background: '#111118',
          border: '1px solid #2a2a38',
          borderRadius: '8px',
          padding: '40px',
        }}>
          <div style={{ marginBottom: '24px' }}>
            <p style={{
              fontFamily: '"DM Mono", monospace',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.15em',
              color: '#4f8ef7',
              marginBottom: '6px',
            }}>
              ● LIOCICHLA
            </p>
            <p style={{ fontSize: '12px', color: '#6b6b80' }}>
              Asset Intelligence Platform
            </p>
          </div>

          <div style={{ borderTop: '1px solid #2a2a38', marginBottom: '28px' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <label style={labelStyle}>Username</label>
              <input
                style={inputStyle}
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter username"
                autoComplete="username"
              />
            </div>
            <div>
              <label style={labelStyle}>Password</label>
              <input
                style={inputStyle}
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter password"
                autoComplete="current-password"
              />
            </div>
          </div>

          {error && (
            <p style={{ color: '#f74f4f', fontSize: '12px', marginTop: '16px' }}>
              {error}
            </p>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              width: '100%',
              height: '44px',
              background: loading ? '#3a6bc4' : '#4f8ef7',
              border: 'none',
              borderRadius: '4px',
              marginTop: '32px',
              color: 'white',
              fontFamily: '"DM Mono", monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              fontSize: '13px',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'opacity 150ms',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            {loading ? (
              <span style={{ display: 'flex', gap: '4px' }}>
                {[0, 1, 2].map(i => (
                  <span key={i} style={{
                    width: '6px', height: '6px',
                    borderRadius: '50%', background: 'white',
                    animation: `pulse 1s ease-in-out ${i * 0.2}s infinite`,
                    display: 'inline-block',
                  }} />
                ))}
              </span>
            ) : 'Authenticate'}
          </button>

          <p style={{
            textAlign: 'center',
            fontSize: '12px',
            color: '#6b6b80',
            marginTop: '20px',
          }}>
            No account?{' '}
            <Link href="/register" style={{ color: '#4f8ef7', textDecoration: 'none' }}>
              Create one
            </Link>
          </p>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            marginTop: '20px',
            paddingTop: '20px',
            borderTop: '1px solid #2a2a38',
          }}>
            <Lock size={11} color="#6b6b80" />
            <span style={{ fontSize: '11px', color: '#6b6b80' }}>
              Secured with OAuth 2.0
            </span>
          </div>
        </div>
      </div>
    </>
  )
}