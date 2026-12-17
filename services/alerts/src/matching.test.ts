import { describe, expect, it } from 'vitest'
import { findMatchingRules } from './matching.js'

describe('findMatchingRules', () => {
  it('matches above and below conditions for the tick price', () => {
    const rules = [
      {
        id: '1',
        userId: 'user-1',
        symbol: 'AAPL',
        direction: 'above' as const,
        threshold: 190,
      },
      {
        id: '2',
        userId: 'user-1',
        symbol: 'AAPL',
        direction: 'below' as const,
        threshold: 180,
      },
    ]

    expect(
      findMatchingRules(rules, {
        symbol: 'AAPL',
        price: 195,
        ts: 123,
      }),
    ).toEqual([rules[0]])
    expect(
      findMatchingRules(rules, {
        symbol: 'AAPL',
        price: 175,
        ts: 123,
      }),
    ).toEqual([rules[1]])
  })

  it('does not match equality', () => {
    expect(
      findMatchingRules(
        [
          {
            id: '1',
            userId: 'user-1',
            symbol: 'AAPL',
            direction: 'above',
            threshold: 190,
          },
        ],
        { symbol: 'AAPL', price: 190, ts: 123 },
      ),
    ).toEqual([])
  })
})
