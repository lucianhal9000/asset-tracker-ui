'use client'

import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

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

function createPulsingIcon(status: Asset['status']) {
  const colors = {
    active: { main: '#22c97a', ring: '#22c97a' },
    inactive: { main: '#6b6b80', ring: '#6b6b80' },
    lost: { main: '#f74f4f', ring: '#f74f4f' },
  }
  const { main, ring } = colors[status]
  const animation = status === 'lost'
    ? 'ping-fast 1s ease-out infinite'
    : status === 'active'
    ? 'ping 1.8s ease-out infinite'
    : 'none'

  const html = `
    <div style="position:relative;width:20px;height:20px;display:flex;align-items:center;justify-content:center;">
      ${animation !== 'none' ? `<div style="
        position:absolute;width:20px;height:20px;border-radius:50%;
        background:${ring};opacity:0.4;
        animation:${animation};
      "></div>` : ''}
      <div style="
        width:10px;height:10px;border-radius:50%;
        background:${main};
        border:2px solid rgba(255,255,255,0.3);
        position:relative;z-index:1;
      "></div>
    </div>
  `

  return L.divIcon({
    html,
    className: '',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -14],
  })
}

function FitBounds({ assets }: { assets: Asset[] }) {
  const map = useMap()
  const fitted = useRef(false)

  useEffect(() => {
    if (fitted.current) return
    const withLocation = assets.filter(a => a.latest_location)
    if (withLocation.length === 0) return

    if (withLocation.length === 1) {
      const loc = withLocation[0].latest_location!
      map.setView([parseFloat(loc.latitude), parseFloat(loc.longitude)], 13)
    } else {
      const bounds = L.latLngBounds(
        withLocation.map(a => [
          parseFloat(a.latest_location!.latitude),
          parseFloat(a.latest_location!.longitude),
        ])
      )
      map.fitBounds(bounds, { padding: [60, 60] })
    }
    fitted.current = true
  }, [assets, map])

  return null
}

export default function MapInner({ assets }: { assets: Asset[] }) {
  const assetsWithLocation = assets.filter(a => a.latest_location)

  return (
    <MapContainer
      center={[20, 0]}
      zoom={2}
      style={{ width: '100%', height: '100%' }}
      zoomControl={true}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
      />

      <FitBounds assets={assets} />

      {assetsWithLocation.map(asset => {
        const loc = asset.latest_location!
        const lat = parseFloat(loc.latitude)
        const lng = parseFloat(loc.longitude)

        return (
          <Marker
            key={asset.id}
            position={[lat, lng]}
            icon={createPulsingIcon(asset.status)}
          >
            <Popup>
              <div style={{ minWidth: '160px', padding: '4px 0' }}>
                <p style={{
                  fontWeight: 600, fontSize: '13px',
                  color: '#e8e8f0', margin: '0 0 4px',
                }}>
                  {asset.name}
                </p>
                <p style={{
                  fontFamily: '"DM Mono", monospace',
                  fontSize: '10px', color: '#6b6b80',
                  margin: '0 0 8px',
                }}>
                  {asset.id.slice(0, 8)}...
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <div style={{
                    width: '6px', height: '6px', borderRadius: '50%',
                    background: asset.status === 'active' ? '#22c97a' : asset.status === 'lost' ? '#f74f4f' : '#6b6b80',
                    flexShrink: 0,
                  }} />
                  <span style={{
                    fontSize: '11px', color: '#6b6b80',
                    textTransform: 'capitalize',
                  }}>
                    {asset.status} · {asset.asset_type}
                  </span>
                </div>
                <p style={{
                  fontFamily: '"DM Mono", monospace',
                  fontSize: '10px', color: '#6b6b80', margin: 0,
                }}>
                  {lat.toFixed(4)}, {lng.toFixed(4)}
                </p>
                <p style={{
                  fontSize: '10px', color: '#6b6b80',
                  margin: '4px 0 0',
                }}>
                  {new Date(loc.timestamp).toLocaleString()}
                </p>
              </div>
            </Popup>
          </Marker>
        )
      })}

      {assetsWithLocation.length === 0 && (
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          background: 'rgba(17,17,24,0.85)',
          border: '1px solid #2a2a38',
          borderRadius: '8px', padding: '16px 24px',
          zIndex: 1000, pointerEvents: 'none',
        }}>
          <p style={{
            fontFamily: '"DM Mono", monospace',
            fontSize: '12px', color: '#6b6b80', margin: 0,
          }}>
            No assets with location data
          </p>
        </div>
      )}
    </MapContainer>
  )
}
                                              