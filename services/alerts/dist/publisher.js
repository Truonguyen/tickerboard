export class KafkaAlertPublisher {
    producer;
    topic;
    dlqTopic;
    maxAttempts;
    retryDelayMs;
    constructor(producer, topic, dlqTopic, maxAttempts, retryDelayMs) {
        this.producer = producer;
        this.topic = topic;
        this.dlqTopic = dlqTopic;
        this.maxAttempts = maxAttempts;
        this.retryDelayMs = retryDelayMs;
    }
    async publish(event) {
        let lastError;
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
                });
                return;
            }
            catch (error) {
                lastError = error;
                if (attempt + 1 < this.maxAttempts) {
                    await new Promise((resolve) => setTimeout(resolve, this.retryDelayMs * 2 ** attempt));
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
                        error: lastError instanceof Error
                            ? lastError.message
                            : 'alert publish failed',
                    }),
                },
            ],
        });
    }
}
