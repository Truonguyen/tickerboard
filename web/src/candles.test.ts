import { describe, expect, it } from 'vitest'
import {
  applyTickToCandle,
  parseHistoryResponse,
  toChartCandle,
} from './candles'

describe('parseHistoryResponse', () => {
  it('validates the response and returns candles in ascending order', () => {
    expect(
      parseHistoryResponse(
        {
          symbol: 'AAPL',
          interval: '1m',
          candles: [
            { ts: 120000, open: 12, high: 13, low: 11, close: 12 },
            { ts: 60000, open: 10, high: 12, low: 9, close: 11 },
          ],
        },
        'AAPL',
        '1m',
      ).map((candle) => candle.ts),
    ).toEqual([60000, 120000])
  })

  it('rejects malformed or mismatched history', () => {
    expect(() =>
      parseHistoryResponse(
        { symbol: 'MSFT', interval: '1m', candles: [] },
        'AAPL',
        '1m',
      ),
    ).toThrow('History response has an invalid shape')
  })
})

describe('live candle updates', () => {
  it('converts history buckets to chart time and aggregates ticks', () => {
    const historical = toChartCandle(
      { ts: 60000, open: 10, high: 11, low: 9, close: 10 },
      '1m',
    )
    const updated = applyTickToCandle(
      historical,
      { symbol: 'AAPL', price: 12, ts: 61000 },
      '1m',
    )

    expect(updated).toEqual({
      time: 60,
      open: 10,
      high: 12,
      low: 9,
      close: 12,
    })
  })

  it('starts a new candle at the next bucket and ignores out-of-order ticks', () => {
    const current = toChartCandle(
      { ts: 60000, open: 10, high: 11, low: 9, close: 10 },
      '1m',
    )

    expect(
      applyTickToCandle(
        current,
        { symbol: 'AAPL', price: 15, ts: 120000 },
        '1m',
      ),
    ).toEqual({
      time: 120,
      open: 15,
      high: 15,
      low: 15,
      close: 15,
    })
    expect(
      applyTickToCandle(
        current,
        { symbol: 'AAPL', price: 8, ts: 30000 },
        '1m',
      ),
    ).toBe(current)
  })
})
