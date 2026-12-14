import { useEffect, useState } from 'react'
import { parseTick } from '../tick'
import type { ConnectionStatus, Tick } from '../types'

const RECONNECT_DELAY_MS = 1500

export interface TickStreamState {
  ticks: Tick[]
  status: ConnectionStatus
  error: string | null
}

export function useTickStream(url: string): TickStreamState {
  const [latestTicks, setLatestTicks] = useState(new Map<string, Tick>())
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let disposed = false
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined
    let socket: WebSocket | undefined

    const scheduleReconnect = () => {
      if (disposed) return

      setStatus('reconnecting')
      reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS)
    }

    function connect() {
      if (disposed) return

      setStatus('connecting')
      setError(null)
      socket = new WebSocket(url)

      socket.onopen = () => {
        setStatus('live')
        setError(null)
      }

      socket.onmessage = (event) => {
        if (typeof event.data !== 'string') {
          setError('Received an unsupported tick message')
          return
        }

        try {
          const tick = parseTick(event.data)
          setLatestTicks((current) => {
            const next = new Map(current)
            next.set(tick.symbol, tick)
            return next
          })
        } catch (messageError) {
          setError(
            messageError instanceof Error
              ? messageError.message
              : 'Received an invalid tick',
          )
        }
      }

      socket.onerror = () => {
        setStatus('offline')
        setError('Unable to reach the live market stream')
      }

      socket.onclose = scheduleReconnect
    }

    connect()

    return () => {
      disposed = true
      if (reconnectTimer !== undefined) {
        clearTimeout(reconnectTimer)
      }
      socket?.close()
    }
  }, [url])

  return {
    ticks: Array.from(latestTicks.values()).sort((left, right) =>
      left.symbol.localeCompare(right.symbol),
    ),
    status,
    error,
  }
}
