import type { Producer } from 'kafkajs'

export interface AlertEvent {
  ruleId: string
  userId: string
  symbol: string
  direction: 'above' | 'below'
  threshold: number
  price: number
  ts: number
}

export interface AlertPublisher {
  publish(event: AlertEvent): Promise<void>
}

export class KafkaAlertPublisher implements AlertPublisher {
  constructor(
    private readonly producer: Producer,
    private readonly topic: string,
    private readonly dlqTopic: string,
    private readonly maxAttempts: number,
    private readonly retryDelayMs: number,
  ) {}

  async publish(event: AlertEvent): Promise<void> {
    let lastError: unknown

    for (let attempt = 0; attempt < this.maxAttempts; attempt += 1) {
      try {
        await this.producer.send({
          topic: this.topic,
          messages: [
            {
              key: event.ruleId,
              value: JSON.stringify(event),
            },
          ],
        })
        return
      } catch (error) {
        lastError = error
        if (attempt + 1 < this.maxAttempts) {
          await new Promise<void>((resolve) =>
            setTimeout(resolve, this.retryDelayMs * 2 ** attempt),
          )
        }
      }
    }

    await this.producer.send({
      topic: this.dlqTopic,
      messages: [
        {
          key: event.ruleId,
          value: JSON.stringify({
            event,
            error:
              lastError instanceof Error
                ? lastError.message
                : 'alert publish failed',
          }),
        },
      ],
    })
  }
}
