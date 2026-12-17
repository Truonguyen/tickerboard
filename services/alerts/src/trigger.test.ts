import { Pool } from 'pg'
import { describe, expect, it, vi } from 'vitest'
import { triggerRule } from './trigger.js'

const rule = {
  id: '4a71b19d-16a3-4fd8-a31e-cf99220a0d6f',
  userId: 'user-1',
  symbol: 'AAPL',
  direction: 'above' as const,
  threshold: 190,
}

describe('triggerRule', () => {
  it('publishes only when the conditional update changes one row', async () => {
    const pool = new Pool()
    vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [],
      rowCount: 1,
    } as never)
    const publisher = {
      publish: vi.fn(async () => undefined),
    }

    await expect(
      triggerRule(pool, publisher, rule, {
        symbol: 'AAPL',
        price: 195,
        ts: 123,
      }),
    ).resolves.toBe(true)

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining(
        "WHERE id = $1 AND status = 'active'",
      ),
      [rule.id],
    )
    expect(publisher.publish).toHaveBeenCalledOnce()
  })

  it('does not publish a duplicate trigger when the row was already updated', async () => {
    const pool = new Pool()
    vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [],
      rowCount: 0,
    } as never)
    const publisher = {
      publish: vi.fn(async () => undefined),
    }

    await expect(
      triggerRule(pool, publisher, rule, {
        symbol: 'AAPL',
        price: 195,
        ts: 123,
      }),
    ).resolves.toBe(false)

    expect(publisher.publish).not.toHaveBeenCalled()
  })
})
