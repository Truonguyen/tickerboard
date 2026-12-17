import { describe, expect, it, vi } from 'vitest'
import { KafkaAlertPublisher } from './publisher.js'

const alert = {
  ruleId: '4a71b19d-16a3-4fd8-a31e-cf99220a0d6f',
  userId: 'user-1',
  symbol: 'AAPL',
  direction: 'above' as const,
  threshold: 190,
  price: 195,
  ts: 123,
}

describe('KafkaAlertPublisher', () => {
  it('retries alert publishing with backoff before succeeding', async () => {
    const error = new Error('publish failed')
    const send = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockRejectedValueOnce(error)
      .mockResolvedValue(undefined)
    const publisher = new KafkaAlertPublisher(
      { send } as never,
      'alerts',
      'alerts-dlq',
      3,
      0,
    )

    await publisher.publish(alert)

    expect(send).toHaveBeenCalledTimes(3)
    expect(send).toHaveBeenLastCalledWith({
      topic: 'alerts',
      messages: [
        {
          key: alert.ruleId,
          value: JSON.stringify(alert),
        },
      ],
    })
  })

  it('sends to the DLQ after all alert publish attempts fail', async () => {
    const error = new Error('publish failed')
    const send = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(undefined)
    const publisher = new KafkaAlertPublisher(
      { send } as never,
      'alerts',
      'alerts-dlq',
      2,
      0,
    )

    await publisher.publish(alert)

    expect(send).toHaveBeenCalledTimes(3)
    expect(send).toHaveBeenLastCalledWith({
      topic: 'alerts-dlq',
      messages: [
        {
          key: alert.ruleId,
          value: expect.stringContaining('"event"'),
        },
      ],
    })
  })
})
