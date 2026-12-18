import { WebSocket } from 'ws'
import type { Redis } from 'ioredis'
import { describe, expect, it, vi } from 'vitest'
import { loadLatestTicks, sendSnapshot } from './snapshot.js'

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

  describe('loadLatestTicks', () => {
    it('loads JSON latest ticks from Redis for subscribed symbols', async () => {
      const redis = {
        mget: vi.fn(async () => [
          JSON.stringify({ symbol: 'AAPL', price: 189.2, ts: 123 }),
          null,
        ]),
      } as unknown as Pick<Redis, 'mget'>

      await expect(
        loadLatestTicks(redis, ['AAPL', 'MSFT']),
      ).resolves.toEqual(
        new Map([
          ['AAPL', { symbol: 'AAPL', price: 189.2, ts: 123 }],
        ]),
      )
      expect(redis.mget).toHaveBeenCalledWith(
        'latest:AAPL',
        'latest:MSFT',
      )
    })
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
