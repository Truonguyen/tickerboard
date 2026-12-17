export interface ApiConfig {
  port: number
  postgresUrl: string
  corsOrigin: string
  kafkaBrokers: string[]
  kafkaTopic: string
  migrationPath: string
}

function requiredEnvironment(
  environment: NodeJS.ProcessEnv,
  name: string,
): string {
  const value = environment[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function parsePort(value: string): number {
  const port = Number(value)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid API port: ${value}`)
  }
  return port
}

export function loadConfig(environment: NodeJS.ProcessEnv): ApiConfig {
  const brokers = requiredEnvironment(environment, 'KAFKA_BROKERS')

  return {
    port: parsePort(environment.PORT ?? '8083'),
    postgresUrl: requiredEnvironment(environment, 'POSTGRES_URL'),
    corsOrigin: environment.CORS_ORIGIN ?? '*',
    kafkaBrokers: brokers.split(',').map((broker) => broker.trim()),
    kafkaTopic: environment.KAFKA_TOPIC ?? 'rule-changes',
    migrationPath:
      environment.MIGRATION_PATH ?? 'migrations/001_create_rules.sql',
  }
}
