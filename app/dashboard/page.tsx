'use client'

import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useAssetSocket } from '@/hooks/useAssetSocket'

const API_URL = process.env.NEXT_PUBLIC_API_URL

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
}

interface Asset {
  id: string
  name: string
  asset_type: string
  status: 'active' | 'inactive' | 'lost'
  created_at: string
  updated_at: string
  latest_location: { latitude: string; longitude: string; timestamp: string } | null
}

interface Stats {
  total: number
  active: number
  inactive: number
  lost: number
}

const mockChartData = [
  { day: 'Mon', value: 4 },
  { day: 'Tue', value: 7 },
  { day: 'Wed', value: 5 },
  { day: 'Thu', value: 9 },
  { day: 'Fri', value: 6 },
  { day: 'Sat', value: 8 },
  { day: 'Sun', value: 11 },
]

function SkeletonCard() {
  return (
    <div style={{
      background: '#1a1a24',
      borderRadius: '8px',
      padding: '24px',
      height: '100px',
      animation: 'pulse 1.5s ease-in-out infinite',
    }} />
  )
}

function StatCard({ label, value, color, index }: { label: string; value: number; color: string; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      style={{
        background: '#111118',
        border: '1px solid #2a2a38',
        borderRadius: '8px',
        padding: '24px',
        position: 'relative',
        cursor: 'default',
      }}
      whileHover={{ y: -1 }}
    >
      <div style={{
        position: 'absolute', top: '20px', right: '20px',
        width: '8px', height: '8px', borderRadius: '50%',
        background: color,
      }} />
      <p style={{
        fontFamily: '"DM Mono", monospace',
        fontSize: '32px', fontWeight: 500,
        color: '#e8e8f0', margin: '0 0 8px',
      }}>
        {value}
      </p>
      <p style={{
        fontSize: '11px', textTransform: 'uppercase',
        letterSpacing: '0.08em', color: '#6b6b80', margin: 0,
      }}>
        {label}
      </p>
    </motion.div>
  )
}

function StatusPill({ status }: { status: Asset['status'] }) {
  const styles = {
    active: { background: '#22c97a26', color: '#22c97a' },
    inactive: { background: '#6b6b8026', color: '#6b6b80' },
    lost: { background: '#f74f4f26', color: '#f74f4f' },
  }
  return (
    <span style={{
      ...styles[status],
      padding: '2px 8px', borderRadius: '99px',
      fontSize: '11px', fontFamily: '"DM Mono", monospace',
    }}>
      {status}
    </span>
  )
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#1a1a24', border: '1px solid #2a2a38',
        borderRadius: '6px', padding: '8px 12px',
      }}>
        <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '12px', color: '#6b6b80', margin: '0 0 2px' }}>{label}</p>
        <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '14px', color: '#4f8ef7', margin: 0 }}>{payload[0].value}</p>
      </div>
    )
  }
  return null
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [liveIndicator, setLiveIndicator] = useState(false)

  const load = useCallback(async () => {
    try {
      const headers = { Authorization: `Bearer ${getToken()}` }
      const [statsRes, assetsRes] = await Promise.all([
        fetch(`${API_URL}/assets/stats/`, { headers }),
        fetch(`${API_URL}/assets/`, { headers }),
      ])
      if (!statsRes.ok || !assetsRes.ok) throw new Error('Failed to fetch')
      const [statsData, assetsData] = await Promise.all([statsRes.json(), assetsRes.json()])
      setStats(statsData)
      setAssets(assetsData.slice(0, 5))
    } catch {
      setError('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  useAssetSocket({
    onEvent: (event) => {
      setLiveIndicator(true)
      setTimeout(() => setLiveIndicator(false), 2000)
      load()
    }
  })

  return (
    <>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
      `}</style>

      <div>
        {/* Live indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '20px' }}>
          <div style={{
            width: '6px', height: '6px', borderRadius: '50%',
            background: liveIndicator ? '#22c97a' : '#2a2a38',
            transition: 'background 300ms',
          }} />
          <span style={{
            fontFamily: '"DM Mono", monospace', fontSize: '10px',
            color: liveIndicator ? '#22c97a' : '#6b6b80',
            textTransform: 'uppercase', letterSpacing: '0.08em',
            transition: 'color 300ms',
          }}>
            {liveIndicator ? 'Live update received' : 'Listening for updates'}
          </span>
        </div>

        {error && (
          <p style={{ color: '#f74f4f', fontSize: '13px', marginBottom: '16px' }}>{error}</p>
        )}

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '32px' }}>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          ) : stats ? (
            [
              { label: 'Total Assets', value: stats.total, color: '#4f8ef7' },
              { label: 'Active', value: stats.active, color: '#22c97a' },
              { label: 'Inactive', value: stats.inactive, color: '#6b6b80' },
              { label: 'Lost', value: stats.lost, color: '#f74f4f' },
            ].map((s, i) => <StatCard key={s.label} {...s} index={i} />)
          ) : null}
        </div>

        {/* Chart + Recent */}
        <div style={{ display: 'grid', gridTemplateColumns: '65fr 35fr', gap: '24px' }}>
          <div style={{ background: '#111118', border: '1px solid #2a2a38', borderRadius: '8px', padding: '24px' }}>
            <p style={{
              fontFamily: '"DM Mono", monospace', fontSize: '11px',
              textTransform: 'uppercase', letterSpacing: '0.08em',
              color: '#6b6b80', marginBottom: '24px',
            }}>
              Activity — Last 7 Days
            </p>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={mockChartData}>
                <defs>
                  <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f8ef7" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#4f8ef7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" tick={{ fill: '#6b6b80', fontSize: 11, fontFamily: 'DM Mono' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b6b80', fontSize: 11, fontFamily: 'DM Mono' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="value" stroke="#4f8ef7" strokeWidth={2} fill="url(#colorVal)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div style={{ background: '#111118', border: '1px solid #2a2a38', borderRadius: '8px', padding: '24px' }}>
            <p style={{
              fontFamily: '"DM Mono", monospace', fontSize: '11px',
              textTransform: 'uppercase', letterSpacing: '0.08em',
              color: '#6b6b80', marginBottom: '16px',
            }}>
              Recent Assets
            </p>

            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} style={{
                  height: '48px', background: '#1a1a24',
                  borderRadius: '4px', marginBottom: '8px',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }} />
              ))
            ) : assets.length === 0 ? (
              <p style={{ fontSize: '13px', color: '#6b6b80' }}>No assets yet</p>
            ) : (
              assets.map((asset, i) => (
                <motion.div
                  key={asset.id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', padding: '12px 0',
                    borderBottom: i < assets.length - 1 ? '1px solid #2a2a38' : 'none',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '13px', color: '#e8e8f0', margin: '0 0 3px' }}>{asset.name}</p>
                    <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '10px', color: '#6b6b80', margin: 0 }}>
                      {asset.id.slice(0, 8)}...
                    </p>
                  </div>
                  <StatusPill status={asset.status} />
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  )
}