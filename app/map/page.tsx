'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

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

async function fetchAssets(): Promise<Asset[]> {
  const res = await fetch(`${API_URL}/assets/`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  if (!res.ok) throw new Error('Failed to fetch')
  return res.json()
}

const MapComponent = dynamic(() => import('./MapInner'), { ssr: false })

export default function MapPage() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAssets()
      .then(setAssets)
      .catch(() => setError('Failed to load assets'))
      .finally(() => setLoading(false))
  }, [])

  const active = assets.filter(a => a.status === 'active').length
  const inactive = assets.filter(a => a.status === 'inactive').length
  const lost = assets.filter(a => a.status === 'lost').length

  return (
    <>
      <style>{`
        .leaflet-container { background: #0a0a0f !important; }
        .leaflet-popup-content-wrapper {
          background: #1a1a24 !important;
          border: 1px solid #2a2a38 !important;
          border-radius: 6px !important;
          box-shadow: none !important;
          color: #e8e8f0 !important;
        }
        .leaflet-popup-tip { background: #1a1a24 !important; }
        .leaflet-popup-close-button { color: #6b6b80 !important; }
        .leaflet-control-zoom a {
          background: #111118 !important;
          border-color: #2a2a38 !important;
          color: #e8e8f0 !important;
        }
        .leaflet-control-zoom a:hover { background: #1a1a24 !important; }
        .leaflet-control-attribution {
          background: rgba(10,10,15,0.7) !important;
          color: #6b6b80 !important;
        }
        .leaflet-control-attribution a { color: #4f8ef7 !important; }
        @keyframes ping {
          0% { transform: scale(1); opacity: 1; }
          100% { transform: scale(2.5); opacity: 0; }
        }
        @keyframes ping-fast {
          0% { transform: scale(1); opacity: 1; }
          100% { transform: scale(2.5); opacity: 0; }
        }
      `}</style>

      <div style={{ position: 'relative', height: 'calc(100vh - 108px)', margin: '-24px', borderRadius: '0' }}>

        {/* Status overlay */}
        <div style={{
          position: 'absolute', top: '16px', left: '16px', zIndex: 1000,
          background: 'rgba(17,17,24,0.85)',
          backdropFilter: 'blur(8px)',
          border: '1px solid #ffffff15',
          borderRadius: '8px', padding: '14px 18px',
          display: 'flex', flexDirection: 'column', gap: '8px',
          minWidth: '140px',
        }}>
          <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#6b6b80', margin: '0 0 4px' }}>
            Live Assets
          </p>
          {[
            { label: 'Active', count: active, color: '#22c97a' },
            { label: 'Inactive', count: inactive, color: '#6b6b80' },
            { label: 'Lost', count: lost, color: '#f74f4f' },
          ].map(row => (
            <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: row.color, flexShrink: 0 }} />
              <span style={{ fontSize: '12px', color: '#6b6b80', flex: 1 }}>{row.label}</span>
              <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '13px', color: '#e8e8f0' }}>{row.count}</span>
            </div>
          ))}
        </div>

        {loading && (
          <div style={{
            position: 'absolute', inset: 0, background: '#0a0a0f',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 999,
          }}>
            <p style={{ fontFamily: '"DM Mono", monospace', fontSize: '12px', color: '#6b6b80' }}>
              Loading map...
            </p>
          </div>
        )}

        {error && (
          <div style={{
            position: 'absolute', top: '16px', right: '16px', zIndex: 1000,
            background: '#f74f4f26', border: '1px solid #f74f4f',
            borderRadius: '6px', padding: '8px 14px',
            fontSize: '12px', color: '#f74f4f',
          }}>
            {error}
          </div>
        )}

        {!loading && <MapComponent assets={assets} />}
      </div>
    </>
  )
}
