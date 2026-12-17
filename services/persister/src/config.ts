export interface PersisterConfig {
  kafkaBrokers: string[]
  kafkaGroupId: string
  kafkaTopic: string
  postgresUrl: string
  batchMaxMessages: number
  batchIntervalMs: number
  migrationPath: string
  healthPort: number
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

function parsePositiveInteger(
  value: string,
  environmentName: string,
): number {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Invalid ${environmentName}: ${value}`)
  }
  return parsed
}

export function loadConfig(environment: NodeJS.ProcessEnv): PersisterConfig {
  const brokers = requiredEnvironment(environment, 'KAFKA_BROKERS')
  const postgresUrl = requiredEnvironment(environment, 'POSTGRES_URL')

  return {
    kafkaBrokers: brokers.split(',').map((broker) => broker.trim()),
    kafkaGroupId: environment.KAFKA_GROUP_ID ?? 'persister',
    kafkaTopic: environment.KAFKA_TOPIC ?? 'ticks',
    postgresUrl,
    batchMaxMessages: parsePositiveInteger(
      environment.BATCH_MAX_MESSAGES ?? '1000',
      'BATCH_MAX_MESSAGES',
    ),
    batchIntervalMs: parsePositiveInteger(
      environment.BATCH_INTERVAL_MS ?? '500',
      'BATCH_INTERVAL_MS',
    ),
    migrationPath:
      environment.MIGRATION_PATH ??
      'migrations/001_create_ticks.sql',
    healthPort: parsePositiveInteger(
      environment.HEALTH_PORT ?? '8081',
      'HEALTH_PORT',
    ),
  }
}
