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

    broadcastTick([openClient, closedClient], {
      symbol: 'AAPL',
      price: 189.2,
      ts: 123,
    }, vi.fn())

    expect(openClient.send).toHaveBeenCalledWith(
      JSON.stringify({ symbol: 'AAPL', price: 189.2, ts: 123 }),
    )
    expect(closedClient.send).not.toHaveBeenCalled()
  })
})
