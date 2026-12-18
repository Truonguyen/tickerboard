import type { Redis } from 'ioredis'
import { describe, expect, it, vi } from 'vitest'
import { RedisTickWriter } from './redis.js'

describe('RedisTickWriter', () => {
  it('stores the latest tick as JSON in the pipelined update', async () => {
    const evalCommand = vi.fn()
    const pipeline = {
      eval: evalCommand,
      exec: vi.fn(async () => [[null, 1]]),
    }
    const redis = {
      pipeline: vi.fn(() => pipeline),
    } as unknown as Redis
    const writer = new RedisTickWriter(redis)
    const tick = {
      symbol: 'AAPL',
      price: 190.25,
      ts: 123,
    }

    await writer.write(tick, 120_000, 300_000)

    expect(evalCommand).toHaveBeenCalledWith(
      expect.any(String),
      4,
      'processed:AAPL:123',
      'latest:AAPL',
      'candle:AAPL:1m',
      'candle:AAPL:5m',
      '190.25',
      '120000',
      '300000',
      JSON.stringify(tick),
    )
  })
})
