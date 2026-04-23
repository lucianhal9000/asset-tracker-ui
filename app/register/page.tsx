'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, UserPlus } from 'lucide-react'
import Link from 'next/link'

const API_URL = process.env.NEXT_PUBLIC_API_URL

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    password2: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async () => {
    if (!form.username || !form.email || !form.password || !form.password2) {
      setError('Please fill in all required fields')
      return
    }
    if (form.password !== form.password2) {
      setError('Passwords do not match')
      return
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch(`${API_URL}/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      if (!res.ok) {
        const data = await res.json()
        const firstError = Object.values(data)[0]
        setError(Array.isArray(firstError) ? firstError[0] as string : 'Registration failed')
        return
      }

      setSuccess(true)
      setTimeout(() => router.push('/login'), 2000)
    } catch {
      setError('Something went wrong. Try again.')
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

  const fields = [
    { key: 'username', label: 'Username *', type: 'text' },
    { key: 'email', label: 'Email *', type: 'email' },
    { key: 'first_name', label: 'First Name', type: 'text' },
    { key: 'last_name', label: 'Last Name', type: 'text' },
    { key: 'password', label: 'Password *', type: 'password' },
    { key: 'password2', label: 'Confirm Password *', type: 'password' },
  ]

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0a0f; }
        input:focus { border-bottom-color: #4f8ef7 !important; }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div style={{
        minHeight: '100vh',
        background: '#0a0a0f',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}>
        <div style={{
          width: '440px',
          background: '#111118',
          border: '1px solid #2a2a38',
          borderRadius: '8px',
          padding: '40px',
          animation: 'fadeIn 0.2s ease-out',
        }}>
          {/* Header */}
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
              Create your account
            </p>
          </div>

          <div style={{ borderTop: '1px solid #2a2a38', marginBottom: '28px' }} />

          {/* Success state */}
          {success ? (
            <div style={{
              textAlign: 'center',
              padding: '24px 0',
              animation: 'fadeIn 0.2s ease-out',
            }}>
              <div style={{
                width: '48px', height: '48px', borderRadius: '50%',
                background: '#22c97a26', border: '1px solid #22c97a',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px',
              }}>
                <UserPlus size={20} color='#22c97a' />
              </div>
              <p style={{ fontSize: '14px', color: '#e8e8f0', marginBottom: '8px' }}>
                Account created successfully
              </p>
              <p style={{ fontSize: '12px', color: '#6b6b80' }}>
                Redirecting to login...
              </p>
            </div>
          ) : (
            <>
              {/* Two column grid for name fields */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 20px', marginBottom: '0' }}>
                {fields.map(field => (
                  <div
                    key={field.key}
                    style={{
                      gridColumn: ['username', 'email', 'password', 'password2'].includes(field.key) ? 'span 2' : 'span 1',
                    }}
                  >
                    <label style={labelStyle}>{field.label}</label>
                    <input
                      style={inputStyle}
                      type={field.type}
                      value={form[field.key as keyof typeof form]}
                      onChange={e => setForm({ ...form, [field.key]: e.target.value })}
                      onKeyDown={handleKeyDown}
                      placeholder={`Enter ${field.label.replace(' *', '').toLowerCase()}`}
                    />
                  </div>
                ))}
              </div>

              {error && (
                <p style={{ color: '#f74f4f', fontSize: '12px', marginTop: '16px' }}>
                  {error}
                </p>
              )}

              {/* Submit button */}
              <button
                onClick={handleSubmit}
                disabled={loading}
                style={{
                  width: '100%',
                  height: '44px',
                  background: loading ? '#3a6bc4' : '#4f8ef7',
                  border: 'none',
                  borderRadius: '4px',
                  marginTop: '28px',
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
                ) : (
                  <>
                    <UserPlus size={14} />
                    Create Account
                  </>
                )}
              </button>

              {/* Login link */}
              <p style={{
                textAlign: 'center',
                fontSize: '12px',
                color: '#6b6b80',
                marginTop: '20px',
              }}>
                Already have an account?{' '}
                <Link href="/login" style={{ color: '#4f8ef7', textDecoration: 'none' }}>
                  Sign in
                </Link>
              </p>
            </>
          )}

          {/* Footer */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            marginTop: '24px',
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