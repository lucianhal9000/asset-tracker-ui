'use client'

import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useAssetSocket } from '@/hooks/useAssetSocket'
import { Plus, X, MapPin, Activity, Package, AlertTriangle } from 'lucide-react'
import dynamic from 'next/dynamic'

const MapComponent = dynamic(() => import('../map/MapInner'), { ssr: false })

const API_URL = process.env.NEXT_PUBLIC_API_URL

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
}

interface Asset {
  id: string
  name: string
  asset_type: 'vehicle' | 'equipment' | 'person'
  status: 'active' | 'inactive' | 'lost'
  description: string
  created_at: string
  updated_at: string
  latest_location: { latitude: string; longitude: string; timestamp: string } | null
}

interface Stats {
  total: number
  active: number
  inactive: number
  lost: number
  is_admin: boolean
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
      background: '#1a1a24', borderRadius: '8px', padding: '24px',
      height: '100px', animation: 'pulse 1.5s ease-in-out infinite',
    }} />
  )
}

function StatCard({ label, value, color, index, icon }: {
  label: string; value: number; color: string; index: number; icon: React.ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      style={{
        background: '#111118', border: '1px solid #2a2a38',
        borderRadius: '8px', padding: '24px', position: 'relative',
      }}
      whileHover={{ y: -1 }}
    >
      <div style={{ position: 'absolute', top: '20px', right: '20px', color }}>
        {icon}
      </div>
      <p style={{
        fontFamily: '"DM Mono", monospace', fontSize: '32px',
        fontWeight: 500, color: '#e8e8f0', margin: '0 0 8px',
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
      ...styles[status], padding: '2px 8px', borderRadius: '99px',
      fontSize: '11px', fontFamily: '"DM Mono", monospace',
    }}>
      {status}
    </span>
  )
}

function AddAssetModal({ onClose, onAdd }: { onClose: () => void; onAdd: (data: Partial<Asset>) => Promise<void> }) {
  const [form, setForm] = useState<{ name: string; asset_type: Asset['asset_type']; status: Asset['status']; description: string }>({ name: '', asset_type: 'vehicle', status: 'active', description: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Name is required'); return }
    setLoading(true)
    try {
      await onAdd(form)
      onClose()
    } catch { setError('Failed to create asset') }
    finally { setLoading(false) }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'transparent', border: 'none',
    borderBottom: '1px solid #2a2a38', color: '#e8e8f0',
    padding: '8px 0', fontSize: '14px', outline: 'none', boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '11px', textTransform: 'uppercase',
    letterSpacing: '0.08em', color: '#6b6b80', marginBottom: '4px',
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.15 }}
        style={{
          background: '#111118', border: '1px solid #2a2a38',
          borderRadius: '8px', padding: '32px', width: '440px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
          <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6b6b80' }}>New Asset</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#6b6b80', cursor: 'pointer' }}><X size={16} /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={labelStyle}>Name</label>
            <input style={inputStyle} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Enter asset name" />
          </div>
          <div>
            <label style={labelStyle}>Type</label>
            <select style={{ ...inputStyle, cursor: 'pointer' }} value={form.asset_type} onChange={e => setForm({ ...form, asset_type: e.target.value as Asset['asset_type'] })}>
              <option value="vehicle">Vehicle</option>
              <option value="equipment">Equipment</option>
              <option value="person">Person</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Status</label>
            <select style={{ ...inputStyle, cursor: 'pointer' }} value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Asset['status'] })}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="lost">Lost</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Description</label>
            <textarea
              style={{ ...inputStyle, resize: 'none', height: '72px', borderBottom: 'none', border: '1px solid #2a2a38', padding: '8px', borderRadius: '4px' }}
              value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional"
            />
          </div>
        </div>
        {error && <p style={{ color: '#f74f4f', fontSize: '12px', marginTop: '12px' }}>{error}</p>}
        <button
          onClick={handleSubmit} disabled={loading}
          style={{
            width: '100%', height: '44px', background: '#4f8ef7', border: 'none',
            borderRadius: '4px', marginTop: '28px', color: 'white',
            fontFamily: '"DM Mono", monospace', textTransform: 'uppercase',
            letterSpacing: '0.08em', fontSize: '13px',
            cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? '...' : 'Create Asset'}
        </button>
      </motion.div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: '#1a1a24', border: '1px solid #2a2a38', borderRadius: '6px', padding: '8px 12px' }}>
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
  const [showAddModal, setShowAddModal] = useState(false)
  const [activeTab, setActiveTab] = useState<'activity' | 'map'>('activity')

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
      setAssets(assetsData)
    } catch {
      setError('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  useAssetSocket({
    onEvent: () => {
      setLiveIndicator(true)
      setTimeout(() => setLiveIndicator(false), 2000)
      load()
    }
  })

  const handleAdd = async (data: Partial<Asset>) => {
    await fetch(`${API_URL}/assets/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    })
    load()
  }

  const recentAssets = assets.slice(0, 6)
  const assetsWithLocation = assets.filter(a => a.latest_location)

  return (
    <>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        select option { background: #111118; }
      `}</style>

      <div>
        {/* Header row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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

          {stats?.is_admin && (
            <button
              onClick={() => setShowAddModal(true)}
              style={{
                background: '#4f8ef7', color: 'white', border: 'none',
                borderRadius: '4px', padding: '8px 16px', cursor: 'pointer',
                fontFamily: '"DM Mono", monospace', textTransform: 'uppercase',
                letterSpacing: '0.05em', fontSize: '12px',
                display: 'flex', alignItems: 'center', gap: '6px',
              }}
            >
              <Plus size={14} /> Add Asset
            </button>
          )}
        </div>

        {error && <p style={{ color: '#f74f4f', fontSize: '13px', marginBottom: '16px' }}>{error}</p>}

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          ) : stats ? (
            [
              { label: 'Total Assets', value: stats.total, color: '#4f8ef7', icon: <Package size={16} /> },
              { label: 'Active', value: stats.active, color: '#22c97a', icon: <Activity size={16} /> },
              { label: 'Inactive', value: stats.inactive, color: '#6b6b80', icon: <Package size={16} /> },
              { label: 'Lost', value: stats.lost, color: '#f74f4f', icon: <AlertTriangle size={16} /> },
            ].map((s, i) => <StatCard key={s.label} {...s} index={i} />)
          ) : null}
        </div>

        {/* Main content grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '65fr 35fr', gap: '24px' }}>

          {/* Left — Chart/Map with tabs */}
          <div style={{ background: '#111118', border: '1px solid #2a2a38', borderRadius: '8px', overflow: 'hidden' }}>
            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #2a2a38' }}>
              {[
                { id: 'activity', label: 'Activity' },
                { id: 'map', label: 'Map' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as 'activity' | 'map')}
                  style={{
                    padding: '12px 20px',
                    background: 'none', border: 'none',
                    borderBottom: activeTab === tab.id ? '2px solid #4f8ef7' : '2px solid transparent',
                    color: activeTab === tab.id ? '#e8e8f0' : '#6b6b80',
                    fontFamily: '"DM Mono", monospace', fontSize: '11px',
                    textTransform: 'uppercase', letterSpacing: '0.08em',
                    cursor: 'pointer', transition: 'color 150ms',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div style={{ padding: activeTab === 'map' ? '0' : '24px' }}>
              {activeTab === 'activity' ? (
                <>
                  <p style={{
                    fontFamily: '"DM Mono", monospace', fontSize: '11px',
                    textTransform: 'uppercase', letterSpacing: '0.08em',
                    color: '#6b6b80', marginBottom: '24px',
                  }}>
                    Last 7 Days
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
                </>
              ) : (
                <div style={{ height: '312px', position: 'relative' }}>
                  <style>{`
                    .leaflet-container { background: #0a0a0f !important; }
                    .leaflet-popup-content-wrapper { background: #1a1a24 !important; border: 1px solid #2a2a38 !important; border-radius: 6px !important; box-shadow: none !important; color: #e8e8f0 !important; }
                    .leaflet-popup-tip { background: #1a1a24 !important; }
                    .leaflet-control-zoom a { background: #111118 !important; border-color: #2a2a38 !important; color: #e8e8f0 !important; }
                    .leaflet-control-attribution { background: rgba(10,10,15,0.7) !important; color: #6b6b80 !important; }
                    @keyframes ping { 0% { transform: scale(1); opacity: 1; } 100% { transform: scale(2.5); opacity: 0; } }
                    @keyframes ping-fast { 0% { transform: scale(1); opacity: 1; } 100% { transform: scale(2.5); opacity: 0; } }
                  `}</style>
                  {assetsWithLocation.length === 0 ? (
                    <div style={{
                      height: '100%', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', flexDirection: 'column', gap: '8px',
                    }}>
                      <MapPin size={20} color='#2a2a38' />
                      <p style={{ fontSize: '12px', color: '#6b6b80', fontFamily: '"DM Mono", monospace' }}>
                        No assets with location data
                      </p>
                    </div>
                  ) : (
                    <MapComponent assets={assets} />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right — Recent assets */}
          <div style={{ background: '#111118', border: '1px solid #2a2a38', borderRadius: '8px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <p style={{
                fontFamily: '"DM Mono", monospace', fontSize: '11px',
                textTransform: 'uppercase', letterSpacing: '0.08em',
                color: '#6b6b80', margin: 0,
              }}>
                Recent Assets
              </p>
              <span style={{
                background: '#1a1a24', color: '#4f8ef7',
                fontFamily: '"DM Mono", monospace', fontSize: '11px',
                padding: '2px 8px', borderRadius: '4px',
              }}>
                {assets.length}
              </span>
            </div>

            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} style={{ height: '48px', background: '#1a1a24', borderRadius: '4px', marginBottom: '8px', animation: 'pulse 1.5s ease-in-out infinite' }} />
              ))
            ) : recentAssets.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <Package size={24} color='#2a2a38' style={{ margin: '0 auto 8px' }} />
                <p style={{ fontSize: '12px', color: '#6b6b80' }}>No assets yet</p>
                {stats?.is_admin && (
                  <button
                    onClick={() => setShowAddModal(true)}
                    style={{
                      marginTop: '12px', background: 'transparent',
                      border: '1px solid #2a2a38', borderRadius: '4px',
                      padding: '6px 14px', color: '#4f8ef7', cursor: 'pointer',
                      fontFamily: '"DM Mono", monospace', fontSize: '11px',
                      textTransform: 'uppercase',
                    }}
                  >
                    + Add First Asset
                  </button>
                )}
              </div>
            ) : (
              recentAssets.map((asset, i) => (
                <motion.div
                  key={asset.id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', padding: '10px 0',
                    borderBottom: i < recentAssets.length - 1 ? '1px solid #2a2a38' : 'none',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '13px', color: '#e8e8f0', margin: '0 0 2px' }}>{asset.name}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '10px', color: '#6b6b80', margin: 0 }}>
                        {asset.asset_type}
                      </p>
                      {asset.latest_location && (
                        <MapPin size={10} color='#4f8ef7' />
                      )}
                    </div>
                  </div>
                  <StatusPill status={asset.status} />
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showAddModal && (
          <AddAssetModal
            onClose={() => setShowAddModal(false)}
            onAdd={handleAdd}
          />
        )}
      </AnimatePresence>
    </>
  )
}