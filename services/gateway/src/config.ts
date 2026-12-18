export interface GatewayConfig {
  kafkaBrokers: string[]
  kafkaGroupId: string
  kafkaTopic: string
  alertsTopic: string
  redisUrl: string
  wsPort: number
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
    throw new Error(`Invalid WebSocket port: ${value}`)
  }
  return port
}

export function loadConfig(environment: NodeJS.ProcessEnv): GatewayConfig {
  const brokers = requiredEnvironment(environment, 'KAFKA_BROKERS')
  const wsPort = environment.WS_PORT ?? '8080'

  return {
    kafkaBrokers: brokers.split(',').map((broker) => broker.trim()),
    kafkaGroupId: environment.KAFKA_GROUP_ID ?? 'tickerboard-gateway',
    kafkaTopic: environment.KAFKA_TOPIC ?? 'ticks',
    alertsTopic: environment.ALERTS_TOPIC ?? 'alerts',
    redisUrl: environment.REDIS_URL ?? 'redis://localhost:6379',
    wsPort: parsePort(wsPort),
  }
}
