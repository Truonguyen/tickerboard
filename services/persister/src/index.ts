import { createServer } from 'node:http'
import { Kafka, type Consumer } from 'kafkajs'
import { Pool } from 'pg'
import { BatchBuffer } from './batcher.js'
import { loadConfig } from './config.js'
import { handleHistoryRequest } from './history.js'
import { insertTicks } from './insert.js'
import { runMigration } from './migrate.js'
import { highestOffsets, type KafkaOffset } from './offset.js'
import { drainConsumer } from './shutdown.js'
import { parseTick, type Tick } from './tick.js'

interface BufferedTick extends KafkaOffset {
  tick: Tick
}

async function flushBatch(
  pool: Pool,
  consumer: Consumer,
  batch: BufferedTick[],
): Promise<void> {
  await insertTicks(
    pool,
    batch.map((item) => item.tick),
  )
  await consumer.commitOffsets(highestOffsets(batch))
}

async function main(): Promise<void> {
  const config = loadConfig(process.env)
  const pool = new Pool({ connectionString: config.postgresUrl })
  await runMigration(pool, config.migrationPath)
  let kafkaReady = false
  const healthServer = createServer(async (request, response) => {
    const requestUrl = new URL(
      request.url ?? '/',
      `http://${request.headers.host ?? 'localhost'}`,
    )
    if (requestUrl.pathname === '/health') {
      if (request.method !== 'GET') {
        response.writeHead(405).end()
        return
      }

      try {
        await pool.query('SELECT 1')
        const healthy = kafkaReady
        response.writeHead(healthy ? 200 : 503, {
          'content-type': 'application/json',
        })
        response.end(JSON.stringify({ status: healthy ? 'ok' : 'unavailable' }))
      } catch (error) {
        console.error('Persister health check failed', error)
        response.writeHead(503, { 'content-type': 'application/json' })
        response.end(JSON.stringify({ status: 'unavailable' }))
      }
      return
    }

    if (await handleHistoryRequest(request, response, pool)) {
      return
    }

    response.writeHead(404).end()
  })
  healthServer.listen(config.healthPort)
  healthServer.on('error', (error) => {
    console.error('Persister health server error', error)
  })

  const kafka = new Kafka({
    clientId: 'tickerboard-persister',
    brokers: config.kafkaBrokers,
  })
  const consumer = kafka.consumer({ groupId: config.kafkaGroupId })
  consumer.on(consumer.events.GROUP_JOIN, () => {
    kafkaReady = true
  })
  consumer.on(consumer.events.DISCONNECT, () => {
    kafkaReady = false
  })
  consumer.on(consumer.events.CRASH, () => {
    kafkaReady = false
  })

  const batcher = new BatchBuffer<BufferedTick>(
    (batch) => flushBatch(pool, consumer, batch),
    config.batchMaxMessages,
    config.batchIntervalMs,
    (error) => {
      console.error('Failed to persist tick batch', error)
    },
  )
  let messageHandlersInFlight = 0
  let resolveMessageHandlersDrained: (() => void) | undefined

  const waitForMessageHandlers = (): Promise<void> => {
    if (messageHandlersInFlight === 0) {
      return Promise.resolve()
    }

    return new Promise<void>((resolve) => {
      resolveMessageHandlersDrained = resolve
    })
  }

  await consumer.connect()
  await consumer.subscribe({
    topic: config.kafkaTopic,
    fromBeginning: false,
  })

  let shutdownPromise: Promise<void> | undefined
  const shutdown = (): Promise<void> => {
    if (shutdownPromise === undefined) {
      shutdownPromise = (async () => {
        await drainConsumer(
          consumer,
          config.kafkaTopic,
          waitForMessageHandlers,
          () => batcher.close(),
        )
        await consumer.disconnect()
        await pool.end()
        await new Promise<void>((resolve, reject) => {
          healthServer.close((error) => {
            if (error) {
              reject(error)
              return
            }
            resolve()
          })
        })
      })()
    }
    return shutdownPromise
  }

  process.once('SIGINT', () => {
    void shutdown().catch((error: unknown) => {
      console.error('Persister shutdown failed', error)
      process.exitCode = 1
    })
  })
  process.once('SIGTERM', () => {
    void shutdown().catch((error: unknown) => {
      console.error('Persister shutdown failed', error)
      process.exitCode = 1
    })
  })

  console.log(
    `Persister consuming ${config.kafkaTopic} with group ${config.kafkaGroupId}; health on :${config.healthPort}/health`,
  )

  await consumer.run({
    autoCommit: false,
    eachMessage: async ({ topic, partition, message }) => {
      messageHandlersInFlight += 1
      try {
        await batcher.add({
          tick: parseTick(message.value),
          topic,
          partition,
          offset: message.offset,
        })
      } finally {
        messageHandlersInFlight -= 1
        if (messageHandlersInFlight === 0) {
          resolveMessageHandlersDrained?.()
          resolveMessageHandlersDrained = undefined
        }
      }
    },
  })

}

main().catch((error: unknown) => {
  console.error('Persister failed to start', error)
  process.exitCode = 1
})
