export interface AlertsConfig {
  kafkaBrokers: string[]
  kafkaGroupId: string
  ticksTopic: string
  ruleChangesTopic: string
  alertsTopic: string
  alertsDlqTopic: string
  postgresUrl: string
  healthPort: number
  publishMaxAttempts: number
  publishRetryDelayMs: number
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
  name: string,
): number {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Invalid ${name}: ${value}`)
  }
  return parsed
}

export function loadConfig(environment: NodeJS.ProcessEnv): AlertsConfig {
  const brokers = requiredEnvironment(environment, 'KAFKA_BROKERS')

  return {
    kafkaBrokers: brokers.split(',').map((broker) => broker.trim()),
    kafkaGroupId: environment.KAFKA_GROUP_ID ?? 'alerts',
    ticksTopic: environment.TICKS_TOPIC ?? 'ticks',
    ruleChangesTopic:
      environment.RULE_CHANGES_TOPIC ?? 'rule-changes',
    alertsTopic: environment.ALERTS_TOPIC ?? 'alerts',
    alertsDlqTopic: environment.ALERTS_DLQ_TOPIC ?? 'alerts-dlq',
    postgresUrl: requiredEnvironment(environment, 'POSTGRES_URL'),
    healthPort: parsePositiveInteger(
      environment.HEALTH_PORT ?? '8085',
      'HEALTH_PORT',
    ),
    publishMaxAttempts: parsePositiveInteger(
      environment.PUBLISH_MAX_ATTEMPTS ?? '3',
      'PUBLISH_MAX_ATTEMPTS',
    ),
    publishRetryDelayMs: parsePositiveInteger(
      environment.PUBLISH_RETRY_DELAY_MS ?? '500',
      'PUBLISH_RETRY_DELAY_MS',
    ),
  }
}
