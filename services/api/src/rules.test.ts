import { Pool } from 'pg'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { KafkaRuleChangePublisher } from './publisher.js'
import { createRule, deleteRule, listRules } from './rules.js'

const row = {
  id: '4a71b19d-16a3-4fd8-a31e-cf99220a0d6f',
  user_id: 'user-1',
  symbol: 'AAPL',
  direction: 'above',
  threshold: '190.25',
  status: 'active',
  created_at: '2026-01-01T00:00:00.000Z',
  triggered_at: null,
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('rule database operations', () => {
  it('creates a rule with parameterized values and publishes the change', async () => {
    const pool = new Pool()
    const query = vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [row],
    } as never)
    const publisher = {
      publish: vi.fn(async () => undefined),
    }

    await expect(
      createRule(pool, publisher, {
        userId: 'user-1',
        symbol: 'AAPL',
        direction: 'above',
        threshold: 190.25,
      }),
    ).resolves.toEqual({
      id: row.id,
      userId: 'user-1',
      symbol: 'AAPL',
      direction: 'above',
      threshold: 190.25,
      status: 'active',
      createdAt: '2026-01-01T00:00:00.000Z',
      triggeredAt: null,
    })

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO rules'),
      ['user-1', 'AAPL', 'above', 190.25],
    )
    expect(publisher.publish).toHaveBeenCalledWith({
      type: 'created',
      ruleId: row.id,
      userId: 'user-1',
      symbol: 'AAPL',
    })
  })

  it('lists rules for the requested user with a parameterized query', async () => {
    const pool = new Pool()
    const query = vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [row],
    } as never)

    await expect(listRules(pool, 'user-1')).resolves.toHaveLength(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('WHERE user_id = $1'),
      ['user-1'],
    )
  })

  it('deletes a rule and publishes the deleted rule', async () => {
    const pool = new Pool()
    vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [row],
    } as never)
    const publisher = {
      publish: vi.fn(async () => undefined),
    }

    await expect(deleteRule(pool, publisher, row.id)).resolves.toMatchObject({
      id: row.id,
      userId: 'user-1',
    })
    expect(publisher.publish).toHaveBeenCalledWith({
      type: 'deleted',
      ruleId: row.id,
      userId: 'user-1',
      symbol: 'AAPL',
    })
  })

  it('returns null when deleting an unknown rule', async () => {
    const pool = new Pool()
    vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] } as never)
    const publisher = {
      publish: vi.fn(async () => undefined),
    }

    await expect(deleteRule(pool, publisher, row.id)).resolves.toBeNull()
    expect(publisher.publish).not.toHaveBeenCalled()
  })
})

describe('KafkaRuleChangePublisher', () => {
  it('publishes a JSON message to the rule-changes topic', async () => {
    const producer = {
      send: vi.fn(async () => undefined),
    }
    const publisher = new KafkaRuleChangePublisher(
      producer as never,
      'rule-changes',
    )

    await publisher.publish({
      type: 'created',
      ruleId: row.id,
      userId: 'user-1',
      symbol: 'AAPL',
    })

    expect(producer.send).toHaveBeenCalledWith({
      topic: 'rule-changes',
      messages: [
        {
          key: row.id,
          value: JSON.stringify({
            type: 'created',
            ruleId: row.id,
            userId: 'user-1',
            symbol: 'AAPL',
          }),
        },
      ],
    })
  })
})
