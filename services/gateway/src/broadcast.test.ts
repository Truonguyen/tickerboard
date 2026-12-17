import { WebSocket } from 'ws'
import { describe, expect, it, vi } from 'vitest'
import { broadcastTick } from './broadcast.js'

describe('broadcastTick', () => {
  it('sends ticks only to open WebSocket clients', () => {
    const openClient = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    }
    const closedClient = {
      readyState: WebSocket.CLOSED,
      send: vi.fn(),
    }

    broadcastTick(
      [openClient, closedClient],
      { symbol: 'AAPL', price: 189.2, ts: 123 },
      new Map([[openClient, new Set(['AAPL'])]]),
      vi.fn(),
    )

    expect(openClient.send).toHaveBeenCalledWith(
      JSON.stringify({ symbol: 'AAPL', price: 189.2, ts: 123 }),
    )
    expect(closedClient.send).not.toHaveBeenCalled()
  })

  it('only sends ticks matching each client subscription', () => {
    const appleClient = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    }
    const microsoftClient = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    }
    const subscriptions = new Map([
      [appleClient, new Set(['AAPL'])],
      [microsoftClient, new Set(['MSFT'])],
    ])

    broadcastTick(
      [appleClient, microsoftClient],
      { symbol: 'AAPL', price: 189.2, ts: 123 },
      subscriptions,
      vi.fn(),
    )

    expect(appleClient.send).toHaveBeenCalledOnce()
    expect(microsoftClient.send).not.toHaveBeenCalled()
  })

  it('does not send ticks to clients that have not subscribed', () => {
    const client = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    }

    broadcastTick(
      [client],
      { symbol: 'AAPL', price: 189.2, ts: 123 },
      new Map([[client, new Set<string>()]]),
      vi.fn(),
    )

    expect(client.send).not.toHaveBeenCalled()
  })
})
