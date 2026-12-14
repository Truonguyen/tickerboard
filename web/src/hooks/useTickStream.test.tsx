import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MockWebSocket } from '../test/setup'
import { useTickStream } from './useTickStream'

describe('useTickStream', () => {
  it('connects and keeps the latest tick for each symbol', () => {
    const { result } = renderHook(() =>
      useTickStream('ws://gateway.test'),
    )
    const socket = MockWebSocket.instances[0]

    if (!socket) {
      throw new Error('Expected a WebSocket connection')
    }

    act(() => socket.open())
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
})
