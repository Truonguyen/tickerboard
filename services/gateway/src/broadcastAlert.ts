import { WebSocket } from 'ws'
import type { AlertEvent } from './alert.js'
import { toAlertMessage } from './alert.js'

export interface BroadcastAlertClient {
  readyState: number
  send(data: string): void
}

export type AlertSubscriptions = Map<BroadcastAlertClient, Set<string>>

export function broadcastAlert(
  clients: Iterable<BroadcastAlertClient>,
  alert: AlertEvent,
  subscriptions: AlertSubscriptions,
  onError: (error: unknown) => void,
): void {
  const payload = JSON.stringify(toAlertMessage(alert))

  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN) {
      continue
    }

    const symbols = subscriptions.get(client)
    if (symbols === undefined || !symbols.has(alert.symbol)) {
      continue
    }

    try {
      client.send(payload)
    } catch (error) {
      onError(error)
    }
  }
}
