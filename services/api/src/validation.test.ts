import { describe, expect, it } from 'vitest'
import {
  createRuleSchema,
  historyQuerySchema,
  listRulesQuerySchema,
  ruleIdSchema,
} from './validation.js'

describe('historyQuerySchema', () => {
  it('normalizes a valid query and applies the default limit', () => {
    expect(
      historyQuerySchema.parse({
        symbol: ' aapl ',
        interval: '1m',
      }),
    ).toEqual({
      symbol: 'AAPL',
      interval: '1m',
      limit: 200,
    })

  })

  it.each([
    { symbol: '', interval: '1m' },
    { symbol: 'bad symbol', interval: '1m' },
    { symbol: 'AAPL', interval: '15m' },
    { symbol: 'AAPL', interval: '1m', limit: '0' },
    { symbol: 'AAPL', interval: '1m', limit: '1001' },
  ])('rejects invalid input %#', (input) => {
    expect(historyQuerySchema.safeParse(input).success).toBe(false)
  })

  it('accepts 5m and 1h intervals', () => {
    expect(
      historyQuerySchema.parse({
        symbol: 'MSFT',
        interval: '5m',
        limit: '1000',
      }).limit,
    ).toBe(1000)
    expect(
      historyQuerySchema.parse({
        symbol: 'NVDA',
        interval: '1h',
        limit: '10',
      }).interval,
    ).toBe('1h')
  })
})

describe('rule validation', () => {
  it('normalizes valid rule input', () => {
    expect(
      createRuleSchema.parse({
        userId: ' user-1 ',
        symbol: ' aapl ',
        direction: 'above',
        threshold: 190.25,
      }),
    ).toEqual({
      userId: 'user-1',
      symbol: 'AAPL',
      direction: 'above',
      threshold: 190.25,
    })
  })

  it.each([
    { userId: '', symbol: 'AAPL', direction: 'above', threshold: 190 },
    {
      userId: 'user-1',
      symbol: 'bad symbol',
      direction: 'above',
      threshold: 190,
    },
    { userId: 'user-1', symbol: 'AAPL', direction: 'at', threshold: 190 },
    {
      userId: 'user-1',
      symbol: 'AAPL',
      direction: 'above',
      threshold: Infinity,
    },
  ])('rejects invalid rule input %#', (input) => {
    expect(createRuleSchema.safeParse(input).success).toBe(false)
  })

  it('validates list and delete parameters', () => {
    expect(listRulesQuerySchema.parse({ userId: ' user-1 ' })).toEqual({
      userId: 'user-1',
    })
    expect(
      ruleIdSchema.safeParse('4a71b19d-16a3-4fd8-a31e-cf99220a0d6f').success,
    ).toBe(true)
    expect(ruleIdSchema.safeParse('not-a-uuid').success).toBe(false)
  })
})
