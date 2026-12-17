export class KafkaRuleChangePublisher {
    producer;
    topic;
    constructor(producer, topic) {
        this.producer = producer;
        this.topic = topic;
    }
    async publish(message) {
        await this.producer.send({
            topic: this.topic,
            messages: [
                {
                    key: message.ruleId,
                    value: JSON.stringify(message),
                },
            ],
        });
    }
}
