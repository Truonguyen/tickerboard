import { WebSocket } from 'ws'
import { describe, expect, it, vi } from 'vitest'
import { sendSnapshot } from './snapshot.js'

describe('sendSnapshot', () => {
  it('sends one latest tick per subscribed symbol', () => {
    const client = {
      readyState: WebSocket.OPEN,
      send: vi.fn(),
    }
    const latestTicks = new Map([
      ['AAPL', { symbol: 'AAPL', price: 189.2, ts: 123 }],
      ['MSFT', { symbol: 'MSFT', price: 411.1, ts: 124 }],
    ])

    sendSnapshot(
      client,
      ['AAPL', 'MSFT', 'NVDA'],
      latestTicks,
      vi.fn(),
    )

    expect(client.send).toHaveBeenNthCalledWith(
      1,
      JSON.stringify({ symbol: 'AAPL', price: 189.2, ts: 123 }),
    )
    expect(client.send).toHaveBeenNthCalledWith(
      2,
      JSON.stringify({ symbol: 'MSFT', price: 411.1, ts: 124 }),
    )
    expect(client.send).toHaveBeenCalledTimes(2)
  })

  it('does not send snapshots to closed clients', () => {
    const client = {
      readyState: WebSocket.CLOSED,
      send: vi.fn(),
    }

    sendSnapshot(
      client,
      ['AAPL'],
      new Map([
        ['AAPL', { symbol: 'AAPL', price: 189.2, ts: 123 }],
      ]),
      vi.fn(),
    )

    expect(client.send).not.toHaveBeenCalled()
  })

  it('reports snapshot send failures', () => {
    const error = new Error('send failed')
    const client = {
      readyState: WebSocket.OPEN,
      send: vi.fn(() => {
        throw error
      }),
    }
    const onError = vi.fn()

    sendSnapshot(
      client,
      ['AAPL'],
      new Map([
        ['AAPL', { symbol: 'AAPL', price: 189.2, ts: 123 }],
      ]),
      onError,
    )

    expect(onError).toHaveBeenCalledWith(error)
  })
})
