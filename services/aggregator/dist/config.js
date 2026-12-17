function requiredEnvironment(environment, name) {
    const value = environment[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}
function parsePort(value) {
    const port = Number(value);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`Invalid health port: ${value}`);
    }
    return port;
}
export function loadConfig(environment) {
    const brokers = requiredEnvironment(environment, 'KAFKA_BROKERS');
    return {
        kafkaBrokers: brokers.split(',').map((broker) => broker.trim()),
        kafkaGroupId: environment.KAFKA_GROUP_ID ?? 'aggregator',
        kafkaTopic: environment.KAFKA_TOPIC ?? 'ticks',
        redisUrl: environment.REDIS_URL ?? 'redis://localhost:6379',
        healthPort: parsePort(environment.HEALTH_PORT ?? '8084'),
    };
}
