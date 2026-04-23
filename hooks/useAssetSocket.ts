import { useEffect, useRef, useCallback } from 'react'

type AssetEvent = {
  type: 'asset_created' | 'asset_updated' | 'asset_deleted' | 'telemetry_ping'
  asset: {
    id: string
    name?: string
    asset_type?: string
    status?: string
    description?: string
    created_at?: string
    updated_at?: string
  }
}

type Options = {
  onEvent: (event: AssetEvent) => void
}

export function useAssetSocket({ onEvent }: Options) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onEventRef = useRef(onEvent)

  useEffect(() => {
    onEventRef.current = onEvent
  }, [onEvent])

  const connect = useCallback(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
    if (!token) return

    const ws = new WebSocket(`ws://127.0.0.1:8000/ws/assets/?token=${token}`)
    wsRef.current = ws

    ws.onopen = () => {
      console.log('[WS] Connected to asset stream')
    }

    ws.onmessage = (e) => {
      try {
        const data: AssetEvent = JSON.parse(e.data)
        onEventRef.current(data)
      } catch {
        console.error('[WS] Failed to parse message')
      }
    }

    ws.onclose = (e) => {
      console.log('[WS] Disconnected, reconnecting in 3s...', e.code)
      reconnectTimer.current = setTimeout(connect, 3000)
    }

    ws.onerror = () => {
      ws.close()
    }
  }, [])

  useEffect(() => {
    connect()
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      if (wsRef.current) {
        wsRef.current.onclose = null
        wsRef.current.close()
      }
    }
  }, [connect])
}
