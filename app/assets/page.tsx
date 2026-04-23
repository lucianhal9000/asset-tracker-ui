'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, X, Edit2, Trash2, Plus, Save, XCircle, ShieldOff } from 'lucide-react'
import { useAssetSocket } from '@/hooks/useAssetSocket'

interface Location {
  latitude: string
  longitude: string
  timestamp: string
}

interface Asset {
  id: string
  name: string
  asset_type: 'vehicle' | 'equipment' | 'person'
  status: 'active' | 'inactive' | 'lost'
  description: string
  created_at: string
  updated_at: string
  latest_location: Location | null
}

const API_URL = process.env.NEXT_PUBLIC_API_URL

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
}

async function fetchAssets(filters?: { status?: string; asset_type?: string }): Promise<Asset[]> {
  const params = new URLSearchParams()
  if (filters?.status && filters.status !== 'all') params.append('status', filters.status)
  if (filters?.asset_type && filters.asset_type !== 'all') params.append('asset_type', filters.asset_type)
  const res = await fetch(`${API_URL}/assets/?${params.toString()}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  if (!res.ok) throw new Error('Failed to fetch assets')
  return res.json()
}

async function fetchIsAdmin(): Promise<boolean> {
  const res = await fetch(`${API_URL}/assets/stats/`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  if (!res.ok) return false
  const data = await res.json()
  return data.is_admin === true
}

async function createAsset(data: Partial<Asset>): Promise<Asset> {
  const res = await fetch(`${API_URL}/assets/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to create asset')
  return res.json()
}

async function updateAsset(id: string, data: Partial<Asset>): Promise<Asset> {
  const res = await fetch(`${API_URL}/assets/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to update asset')
  return res.json()
}

async function deleteAsset(id: string): Promise<void> {
  await fetch(`${API_URL}/assets/${id}/`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  })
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
      padding: '2px 10px',
      borderRadius: '99px',
      fontSize: '12px',
      fontFamily: '"DM Mono", monospace',
    }}>
      {status}
    </span>
  )
}

function SkeletonRow() {
  return (
    <tr>
      {[1, 2, 3, 4, 5, 6].map(i => (
        <td key={i} style={{ padding: '16px' }}>
          <div style={{
            height: '14px',
            background: '#1a1a24',
            borderRadius: '4px',
            animation: 'pulse 1.5s ease-in-out infinite',
          }} />
        </td>
      ))}
    </tr>
  )
}

function AddAssetModal({ onClose, onAdd }: { onClose: () => void; onAdd: (data: Partial<Asset>) => Promise<void> }) {
  const [form, setForm] = useState<{ name: string; asset_type: Asset['asset_type']; status: Asset['status']; description: string }>({
    name: '', asset_type: 'vehicle', status: 'active', description: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Name is required'); return }
    setLoading(true)
    setError('')
    try {
      await onAdd(form)
      onClose()
    } catch {
      setError('Failed to create asset')
    } finally {
      setLoading(false)
    }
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
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.15 }}
        style={{ background: '#111118', border: '1px solid #2a2a38', borderRadius: '8px', padding: '32px', width: '440px' }}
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
              value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description"
            />
          </div>
        </div>
        {error && <p style={{ color: '#f74f4f', fontSize: '12px', marginTop: '12px' }}>{error}</p>}
        <button
          onClick={handleSubmit} disabled={loading}
          style={{
            width: '100%', height: '44px', background: '#4f8ef7', border: 'none', borderRadius: '4px',
            marginTop: '28px', color: 'white', fontFamily: '"DM Mono", monospace',
            textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '13px',
            cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? '...' : 'Create Asset'}
        </button>
      </motion.div>
    </div>
  )
}

function AssetDrawer({
  asset, onClose, onDelete, onUpdate, isAdmin,
}: {
  asset: Asset
  onClose: () => void
  onDelete: (id: string) => void
  onUpdate: (id: string, data: Partial<Asset>) => Promise<void>
  isAdmin: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    name: asset.name, asset_type: asset.asset_type,
    status: asset.status, description: asset.description,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      await onUpdate(asset.id, form)
      setEditing(false)
    } catch {
      setError('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'transparent', border: 'none',
    borderBottom: '1px solid #2a2a38', color: '#e8e8f0',
    padding: '6px 0', fontSize: '13px', outline: 'none', boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = {
    fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em',
    color: '#6b6b80', marginBottom: '4px', display: 'block',
  }

  return (
    <motion.div
      initial={{ x: 380 }} animate={{ x: 0 }} exit={{ x: 380 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      style={{
        position: 'fixed', right: 0, top: 0, width: '380px', height: '100vh',
        background: '#111118', borderLeft: '1px solid #2a2a38',
        zIndex: 50, padding: '24px', display: 'flex', flexDirection: 'column', overflowY: 'auto',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#e8e8f0', margin: 0 }}>{asset.name}</h2>
          <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '11px', color: '#6b6b80', marginTop: '4px' }}>{asset.id.slice(0, 8)}...</p>
          {!isAdmin && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
              <ShieldOff size={11} color='#6b6b80' />
              <span style={{ fontSize: '11px', color: '#6b6b80', fontFamily: '"DM Mono", monospace' }}>View only</span>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {isAdmin && !editing && (
            <button
              onClick={() => setEditing(true)}
              style={{ background: '#1a1a24', border: '1px solid #2a2a38', borderRadius: '4px', padding: '6px 10px', cursor: 'pointer', color: '#4f8ef7', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <Edit2 size={13} />
              <span style={{ fontSize: '11px', fontFamily: '"DM Mono", monospace' }}>Edit</span>
            </button>
          )}
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#6b6b80', cursor: 'pointer', padding: '4px' }}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', flex: 1 }}>
        {editing ? (
          <section>
            <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4f8ef7', marginBottom: '16px' }}>Editing</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Name</label>
                <input style={inputStyle} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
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
                  style={{ ...inputStyle, resize: 'none', height: '80px', borderBottom: 'none', border: '1px solid #2a2a38', padding: '8px', borderRadius: '4px' }}
                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>
            {error && <p style={{ color: '#f74f4f', fontSize: '12px', marginTop: '8px' }}>{error}</p>}
            <div style={{ display: 'flex', gap: '8px', marginTop: '20px' }}>
              <button
                onClick={handleSave} disabled={saving}
                style={{
                  flex: 1, height: '38px', background: '#4f8ef7', border: 'none', borderRadius: '4px',
                  color: 'white', fontFamily: '"DM Mono", monospace', fontSize: '12px',
                  textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer',
                  opacity: saving ? 0.7 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                }}
              >
                <Save size={13} /> {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={() => { setEditing(false); setForm({ name: asset.name, asset_type: asset.asset_type, status: asset.status, description: asset.description }) }}
                style={{
                  flex: 1, height: '38px', background: 'transparent', border: '1px solid #2a2a38',
                  borderRadius: '4px', color: '#6b6b80', fontFamily: '"DM Mono", monospace',
                  fontSize: '12px', textTransform: 'uppercase', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                }}
              >
                <XCircle size={13} /> Cancel
              </button>
            </div>
          </section>
        ) : (
          <>
            <section>
              <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6b6b80', marginBottom: '12px' }}>Details</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { label: 'Type', value: asset.asset_type },
                  { label: 'Status', value: <StatusPill status={asset.status} /> },
                  { label: 'Created', value: new Date(asset.created_at).toLocaleDateString() },
                  { label: 'Updated', value: new Date(asset.updated_at).toLocaleDateString() },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #2a2a38' }}>
                    <span style={{ fontSize: '13px', color: '#6b6b80' }}>{row.label}</span>
                    <span style={{ fontSize: '13px', color: '#e8e8f0', textTransform: 'capitalize' }}>{row.value}</span>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6b6b80', marginBottom: '12px' }}>Latest Location</p>
              {asset.latest_location ? (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <MapPin size={14} color='#4f8ef7' />
                  <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '12px', color: '#6b6b80' }}>
                    {asset.latest_location.latitude}, {asset.latest_location.longitude}
                  </span>
                </div>
              ) : (
                <p style={{ fontSize: '13px', color: '#6b6b80' }}>No location data</p>
              )}
            </section>

            {asset.description && (
              <section>
                <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6b6b80', marginBottom: '12px' }}>Description</p>
                <p style={{ fontSize: '13px', color: '#e8e8f0', lineHeight: 1.6 }}>{asset.description}</p>
              </section>
            )}
          </>
        )}
      </div>

      {isAdmin && !editing && (
        <button
          onClick={() => onDelete(asset.id)}
          style={{
            width: '100%', padding: '12px', marginTop: '24px',
            background: '#f74f4f26', color: '#f74f4f',
            border: '1px solid #f74f4f', borderRadius: '4px',
            fontSize: '13px', cursor: 'pointer', fontFamily: '"DM Mono", monospace',
            textTransform: 'uppercase', letterSpacing: '0.05em',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
          }}
        >
          <Trash2 size={13} /> Delete Asset
        </button>
      )}
    </motion.div>
  )
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [data, adminStatus] = await Promise.all([
        fetchAssets({ status: statusFilter, asset_type: typeFilter }),
        fetchIsAdmin(),
      ])
      setAssets(data)
      setIsAdmin(adminStatus)
    } catch {
      setError('Failed to load assets')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, typeFilter])

  useEffect(() => { load() }, [load])

  useAssetSocket({ onEvent: () => { load() } })

  const handleDelete = async (id: string) => {
    await deleteAsset(id)
    setSelectedAsset(null)
    load()
  }

  const handleAdd = async (data: Partial<Asset>) => {
    await createAsset(data)
    load()
  }

  const handleUpdate = async (id: string, data: Partial<Asset>) => {
    await updateAsset(id, data)
    setAssets(assets.map(a => a.id === id ? { ...a, ...data } : a))
    setSelectedAsset(prev => prev ? { ...prev, ...data } : null)
    load()
  }

  const selectStyle: React.CSSProperties = {
    background: '#1a1a24', border: '1px solid #2a2a38', color: '#6b6b80',
    padding: '6px 12px', borderRadius: '4px', fontSize: '12px',
    cursor: 'pointer', fontFamily: '"DM Mono", monospace',
  }

  return (
    <>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        select option { background: #111118; }
      `}</style>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '20px', fontWeight: 600, color: '#e8e8f0', margin: 0 }}>Assets</h1>
            <span style={{ background: '#1a1a24', color: '#4f8ef7', fontFamily: '"DM Mono", monospace', fontSize: '12px', padding: '2px 8px', borderRadius: '4px' }}>
              {assets.length}
            </span>
            {!isAdmin && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#6b6b8015', border: '1px solid #2a2a38', padding: '2px 8px', borderRadius: '4px' }}>
                <ShieldOff size={11} color='#6b6b80' />
                <span style={{ fontSize: '11px', color: '#6b6b80', fontFamily: '"DM Mono", monospace' }}>Viewer</span>
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <select style={selectStyle} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="lost">Lost</option>
            </select>
            <select style={selectStyle} value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
              <option value="all">All Types</option>
              <option value="vehicle">Vehicle</option>
              <option value="equipment">Equipment</option>
              <option value="person">Person</option>
            </select>
            {isAdmin && (
              <button
                onClick={() => setShowAddModal(true)}
                style={{
                  background: '#4f8ef7', color: 'white', border: 'none', borderRadius: '4px',
                  padding: '8px 16px', cursor: 'pointer', fontFamily: '"DM Mono", monospace',
                  textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '12px',
                  display: 'flex', alignItems: 'center', gap: '6px',
                }}
              >
                <Plus size={14} /> Add Asset
              </button>
            )}
          </div>
        </div>

        {error && <p style={{ color: '#f74f4f', fontSize: '13px', marginBottom: '16px' }}>{error}</p>}

        <div style={{ border: '1px solid #2a2a38', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2a2a38' }}>
                {['Name', 'Type', 'Status', 'Last Seen', 'Location', ...(isAdmin ? ['Actions'] : [])].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6b6b80', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : assets.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: '#6b6b80', fontSize: '13px' }}>No assets found</td>
                </tr>
              ) : (
                assets.map(asset => (
                  <tr
                    key={asset.id}
                    onClick={() => setSelectedAsset(asset)}
                    style={{ borderBottom: '1px solid #2a2a38', cursor: 'pointer', transition: 'background 150ms' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#1a1a24')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: 500, color: '#e8e8f0' }}>{asset.name}</td>
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: '#6b6b80', textTransform: 'capitalize' }}>{asset.asset_type}</td>
                    <td style={{ padding: '14px 16px' }}><StatusPill status={asset.status} /></td>
                    <td style={{ padding: '14px 16px', fontSize: '12px', color: '#6b6b80' }}>{new Date(asset.updated_at).toLocaleDateString()}</td>
                    <td style={{ padding: '14px 16px', fontFamily: '"DM Mono", monospace', fontSize: '11px', color: '#6b6b80' }}>
                      {asset.latest_location
                        ? `${parseFloat(asset.latest_location.latitude).toFixed(4)}, ${parseFloat(asset.latest_location.longitude).toFixed(4)}`
                        : 'No data'}
                    </td>
                    {isAdmin && (
                      <td style={{ padding: '14px 16px' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: '12px' }}>
                          <Edit2 size={15} style={{ color: '#6b6b80', cursor: 'pointer' }}
                            onClick={() => setSelectedAsset(asset)}
                            onMouseEnter={e => (e.currentTarget.style.color = '#4f8ef7')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#6b6b80')}
                          />
                          <Trash2 size={15} style={{ color: '#6b6b80', cursor: 'pointer' }}
                            onClick={() => handleDelete(asset.id)}
                            onMouseEnter={e => (e.currentTarget.style.color = '#f74f4f')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#6b6b80')}
                          />
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {selectedAsset && (
          <AssetDrawer
            asset={selectedAsset}
            onClose={() => setSelectedAsset(null)}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
            isAdmin={isAdmin}
          />
        )}
      </AnimatePresence>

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