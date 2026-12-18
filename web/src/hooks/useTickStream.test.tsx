import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MockWebSocket } from '../test/setup'
import { getReconnectDelay, useTickStream } from './useTickStream'

describe('useTickStream', () => {
  it('connects and keeps the latest tick for each symbol', () => {
    const { result } = renderHook(() =>
      useTickStream('ws://gateway.test', ['AAPL', 'MSFT']),
    )
    const socket = MockWebSocket.instances[0]

    if (!socket) {
      throw new Error('Expected a WebSocket connection')
    }

    act(() => socket.open())
    expect(socket.sentMessages).toEqual([
      JSON.stringify({ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }),
    ])
    act(() =>
      socket.message(
        JSON.stringify({ symbol: 'AAPL', price: 198.73, ts: 123 }),
      ),
    )
    act(() =>
      socket.message(
        JSON.stringify({ symbol: 'AAPL', price: 198.81, ts: 124 }),
      ),
    )

    expect(result.current.status).toBe('live')
    expect(result.current.ticks).toEqual([
      { symbol: 'AAPL', price: 198.81, ts: 124 },
    ])
  })

  it('uses capped exponential reconnect delays', () => {
    expect(getReconnectDelay(0)).toBe(1000)
    expect(getReconnectDelay(1)).toBe(2000)
    expect(getReconnectDelay(5)).toBe(30000)
    expect(getReconnectDelay(10)).toBe(30000)
  })

  it('reconnects and resends subscriptions after a disconnect', async () => {
    vi.useFakeTimers()
    const { unmount } = renderHook(() =>
      useTickStream('ws://gateway.test', ['NVDA']),
    )
    const firstSocket = MockWebSocket.instances[0]

    if (!firstSocket) {
      throw new Error('Expected initial WebSocket connection')
    }

    act(() => firstSocket.open())
    act(() => firstSocket.close())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })

    const secondSocket = MockWebSocket.instances[1]
    expect(secondSocket).toBeDefined()
    if (!secondSocket) {
      throw new Error('Expected WebSocket reconnect')
    }

    act(() => secondSocket.open())
    expect(secondSocket.sentMessages).toEqual([
      JSON.stringify({ type: 'subscribe', symbols: ['NVDA'] }),
    ])
    unmount()
    vi.useRealTimers()
  })

  it('keeps alert events delivered through the gateway', () => {
    const { result } = renderHook(() =>
      useTickStream('ws://gateway.test', ['AAPL']),
    )
    const socket = MockWebSocket.instances[0]

    if (!socket) {
      throw new Error('Expected a WebSocket connection')
    }

    act(() => socket.open())
    act(() =>
      socket.message(
        JSON.stringify({
          type: 'alert',
          alert: {
            ruleId: 'rule-1',
            userId: 'user-1',
            symbol: 'AAPL',
            direction: 'above',
            threshold: 190,
            price: 195,
            ts: 123,
          },
        }),
      ),
    )

    expect(result.current.alerts).toEqual([
      {
        ruleId: 'rule-1',
        userId: 'user-1',
        symbol: 'AAPL',
        direction: 'above',
        threshold: 190,
        price: 195,
        ts: 123,
      },
    ])
  })
})
