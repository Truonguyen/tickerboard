import { describe, expect, it } from 'vitest'
import { shapeHistoryResponse } from './history.js'

describe('shapeHistoryResponse', () => {
  it('converts database values into the API candle shape', () => {
    expect(
      shapeHistoryResponse(
        [
          {
            bucket_ts: '1734307200000',
            open_price: '189.2',
            high_price: '189.8',
            low_price: '188.9',
            close_price: '189.5',
          },
        ],
        {
          symbol: 'AAPL',
          interval: '1m',
          limit: 200,
        },
      ),
    ).toEqual({
      symbol: 'AAPL',
      interval: '1m',
      candles: [
        {
          ts: 1734307200000,
          open: 189.2,
          high: 189.8,
          low: 188.9,
          close: 189.5,
        },
      ],
    })
  })
})
