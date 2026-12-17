import { describe, expect, it } from 'vitest'
import { parseHistoryQuery } from './history.js'

describe('parseHistoryQuery', () => {
  it('normalizes symbols and parses 1-minute history parameters', () => {
    expect(
      parseHistoryQuery(
        new URL('http://localhost/history?symbol=aapl&interval=1m&limit=200'),
      ),
    ).toEqual({
      symbol: 'AAPL',
      interval: '1m',
      intervalSql: '1 minute',
      limit: 200,
    })
  })

  it('supports 5-minute candles and defaults the limit', () => {
    expect(
      parseHistoryQuery(
        new URL('http://localhost/history?symbol=MSFT&interval=5m'),
      ),
    ).toEqual({
      symbol: 'MSFT',
      interval: '5m',
      intervalSql: '5 minutes',
      limit: 200,
    })
  })

  it.each([
    'http://localhost/history?interval=1m',
    'http://localhost/history?symbol=AAPL&interval=15m',
    'http://localhost/history?symbol=AAPL&interval=1m&limit=0',
    'http://localhost/history?symbol=AAPL&interval=1m&limit=1001',
    'http://localhost/history?symbol=bad%20symbol&interval=1m',
  ])('rejects invalid query %s', (url) => {
    expect(parseHistoryQuery(new URL(url))).toEqual(expect.any(String))
  })
})
