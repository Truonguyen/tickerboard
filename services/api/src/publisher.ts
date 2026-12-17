import type { Producer } from 'kafkajs'

export interface RuleChangeMessage {
  type: 'created' | 'deleted'
  ruleId: string
  userId: string
  symbol: string
}

export interface RuleChangePublisher {
  publish(message: RuleChangeMessage): Promise<void>
}

export class KafkaRuleChangePublisher implements RuleChangePublisher {
  constructor(
    private readonly producer: Producer,
    private readonly topic: string,
  ) {}

  async publish(message: RuleChangeMessage): Promise<void> {
    await this.producer.send({
      topic: this.topic,
      messages: [
        {
          key: message.ruleId,
          value: JSON.stringify(message),
        },
      ],
    })
  }
}
