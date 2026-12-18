import type { Pool } from 'pg'
import { describe, expect, it, vi } from 'vitest'
import { queryHistory, shapeHistoryResponse } from './history.js'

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

describe('queryHistory', () => {
  it('passes a whitelisted interval value to the parameterized query', async () => {
    const pool = {
      query: vi.fn(async () => ({ rows: [] })),
    } as unknown as Pool

    await queryHistory(pool, {
      symbol: 'AAPL',
      interval: '5m',
      limit: 200,
    })

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("WHEN $2 = '5m'"),
      ['AAPL', '5m', 200],
    )
  })
})
