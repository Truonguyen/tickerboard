import { WebSocket } from 'ws'
import type { Tick } from './tick.js'

export interface SnapshotClient {
  readyState: number
  send(data: string): void
}

export function sendSnapshot(
  client: SnapshotClient,
  symbols: Iterable<string>,
  latestTicks: ReadonlyMap<string, Tick>,
  onError: (error: unknown) => void,
): void {
  if (client.readyState !== WebSocket.OPEN) {
    return
  }

  for (const symbol of symbols) {
    const tick = latestTicks.get(symbol)
    if (!tick) {
      continue
    }

    try {
      client.send(JSON.stringify(tick))
    } catch (error) {
      onError(error)
    }
  }
}
