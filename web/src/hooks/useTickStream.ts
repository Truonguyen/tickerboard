import { useEffect, useRef, useState } from 'react'
import { parseAlert } from '../alert'
import { parseTick } from '../tick'
import type {
  AlertEvent,
  ConnectionStatus,
  Tick,
  TickEvent,
} from '../types'

const INITIAL_RECONNECT_DELAY_MS = 1000
const MAX_RECONNECT_DELAY_MS = 30000
const MAX_BUFFERED_TICK_EVENTS = 2000
const MAX_BUFFERED_ALERTS = 50

export function getReconnectDelay(attempt: number): number {
  return Math.min(
    INITIAL_RECONNECT_DELAY_MS * 2 ** attempt,
    MAX_RECONNECT_DELAY_MS,
  )
}

export interface TickStreamState {
  ticks: Tick[]
  tickEvents: TickEvent[]
  alerts: AlertEvent[]
  status: ConnectionStatus
  error: string | null
}

export function useTickStream(
  url: string,
  symbols: string[],
): TickStreamState {
  const [latestTicks, setLatestTicks] = useState(new Map<string, Tick>())
  const [tickEvents, setTickEvents] = useState<TickEvent[]>([])
  const [alerts, setAlerts] = useState<AlertEvent[]>([])
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [error, setError] = useState<string | null>(null)
  const tickSequenceRef = useRef(0)
  const subscribeMessage = JSON.stringify({ type: 'subscribe', symbols })

  useEffect(() => {
    let disposed = false
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined
    let socket: WebSocket | undefined
    let reconnectAttempt = 0

    const scheduleReconnect = () => {
      if (disposed) return

      setStatus('reconnecting')
      reconnectTimer = setTimeout(
        connect,
        getReconnectDelay(reconnectAttempt),
      )
      reconnectAttempt += 1
    }

    function connect() {
      if (disposed) return

      setStatus('connecting')
      setError(null)
      const currentSocket = new WebSocket(url)
      socket = currentSocket

      currentSocket.onopen = () => {
        reconnectAttempt = 0
        setStatus('live')
        setError(null)
        currentSocket.send(subscribeMessage)
      }

      currentSocket.onmessage = (event) => {
        if (typeof event.data !== 'string') {
          setError('Received an unsupported tick message')
          return
        }

        try {
          const alert = parseAlert(event.data)
          if (alert) {
            setAlerts((current) =>
              [...current, alert].slice(-MAX_BUFFERED_ALERTS),
            )
            return
          }

          const tick = parseTick(event.data)
          setLatestTicks((current) => {
            const next = new Map(current)
            next.set(tick.symbol, tick)
            return next
          })
          const tickEvent = { sequence: ++tickSequenceRef.current, tick }
          setTickEvents((current) =>
            [...current, tickEvent].slice(-MAX_BUFFERED_TICK_EVENTS),
          )
        } catch (messageError) {
          setError(
            messageError instanceof Error
              ? messageError.message
              : 'Received an invalid tick',
          )
        }
      }

      currentSocket.onerror = () => {
        setStatus('offline')
        setError('Unable to reach the live market stream')
      }

      currentSocket.onclose = scheduleReconnect
    }

    connect()

    return () => {
      disposed = true
      if (reconnectTimer !== undefined) {
        clearTimeout(reconnectTimer)
      }
      socket?.close()
    }
  }, [url, subscribeMessage])

  return {
    ticks: Array.from(latestTicks.values()).sort((left, right) =>
      left.symbol.localeCompare(right.symbol),
    ),
    tickEvents,
    alerts,
    status,
    error,
  }
}
