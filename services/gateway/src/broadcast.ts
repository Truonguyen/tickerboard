import { WebSocket } from 'ws'
import type { Tick } from './tick.js'

export interface BroadcastClient {
  readyState: number
  send(data: string): void
}

export function broadcastTick(
  clients: Iterable<BroadcastClient>,
  tick: Tick,
  onError: (error: unknown) => void,
): void {
  const payload = JSON.stringify(tick)

  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN) {
      continue
    }

    try {
      client.send(payload)
    } catch (error) {
      onError(error)
    }
  }
}
