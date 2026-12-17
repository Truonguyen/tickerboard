import { describe, expect, it } from 'vitest'
import { bucketStart, updateCandle } from './candle.js'

describe('updateCandle', () => {
  it('aggregates ticks in the current bucket', () => {
    const first = updateCandle(
      null,
      { symbol: 'AAPL', price: 100, ts: 60_000 },
      '1m',
    )

    expect(
      updateCandle(
        first,
        { symbol: 'AAPL', price: 95, ts: 60_500 },
        '1m',
      ),
    ).toEqual({
      open: 100,
      high: 100,
      low: 95,
      close: 95,
      ticks: 2,
      bucket: 60_000,
    })
  })

  it('starts a new 1m candle when the bucket rolls over', () => {
    const previous = updateCandle(
      null,
      { symbol: 'AAPL', price: 100, ts: 60_000 },
      '1m',
    )

    expect(
      updateCandle(
        previous,
        { symbol: 'AAPL', price: 110, ts: 120_000 },
        '1m',
      ),
    ).toEqual({
      open: 110,
      high: 110,
      low: 110,
      close: 110,
      ticks: 1,
      bucket: 120_000,
    })
  })

  it('uses UTC-aligned 5m buckets', () => {
    expect(bucketStart(300_000, '5m')).toBe(300_000)
    expect(bucketStart(599_999, '5m')).toBe(300_000)
  })
})
