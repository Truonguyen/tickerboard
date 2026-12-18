import { WebSocket } from 'ws'
import { describe, expect, it, vi } from 'vitest'
import { broadcastAlert } from './broadcastAlert.js'

describe('broadcastAlert', () => {
  it('sends alerts only to clients subscribed to the symbol', () => {
    const appleClient = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    }
    const microsoftClient = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    }
    const alert = {
      ruleId: 'rule-1',
      userId: 'user-1',
      symbol: 'AAPL',
      direction: 'above' as const,
      threshold: 190,
      price: 195,
      ts: 123,
    }

    broadcastAlert(
      [appleClient, microsoftClient],
      alert,
      new Map([
        [appleClient, new Set(['AAPL'])],
        [microsoftClient, new Set(['MSFT'])],
      ]),
      vi.fn(),
    )

    expect(appleClient.send).toHaveBeenCalledWith(
      JSON.stringify({ type: 'alert', alert }),
    )
    expect(microsoftClient.send).not.toHaveBeenCalled()
  })
})
