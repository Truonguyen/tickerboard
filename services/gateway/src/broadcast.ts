import { WebSocket } from 'ws'
import type { Tick } from './tick.js'

export interface BroadcastClient {
  readyState: number
  send(data: string): void
}

export type ClientSubscriptions = Map<BroadcastClient, Set<string>>

export function broadcastTick(
  clients: Iterable<BroadcastClient>,
  tick: Tick,
  subscriptions: ClientSubscriptions,
  onError: (error: unknown) => void,
): void {
  const payload = JSON.stringify(tick)

  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN) {
      continue
    }

    const symbols = subscriptions.get(client)
    if (symbols === undefined || !symbols.has(tick.symbol)) {
      continue
    }

    try {
      client.send(payload)
    } catch (error) {
      onError(error)
    }
  }
}
