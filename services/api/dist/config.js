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
        throw new Error(`Invalid API port: ${value}`);
    }
    return port;
}
export function loadConfig(environment) {
    const brokers = requiredEnvironment(environment, 'KAFKA_BROKERS');
    return {
        port: parsePort(environment.PORT ?? '8083'),
        postgresUrl: requiredEnvironment(environment, 'POSTGRES_URL'),
        corsOrigin: environment.CORS_ORIGIN ?? '*',
        kafkaBrokers: brokers.split(',').map((broker) => broker.trim()),
        kafkaTopic: environment.KAFKA_TOPIC ?? 'rule-changes',
        migrationPath: environment.MIGRATION_PATH ?? 'migrations/001_create_rules.sql',
    };
}
