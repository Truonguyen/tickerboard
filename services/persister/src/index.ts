import { Kafka, type Consumer } from 'kafkajs'
import { Pool } from 'pg'
import { BatchBuffer } from './batcher.js'
import { loadConfig } from './config.js'
import { insertTicks } from './insert.js'
import { runMigration } from './migrate.js'
import { highestOffsets, type KafkaOffset } from './offset.js'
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

  const kafka = new Kafka({
    clientId: 'tickerboard-persister',
    brokers: config.kafkaBrokers,
  })
  const consumer = kafka.consumer({ groupId: config.kafkaGroupId })

  const batcher = new BatchBuffer<BufferedTick>(
    (batch) => flushBatch(pool, consumer, batch),
    config.batchMaxMessages,
    config.batchIntervalMs,
    (error) => {
      console.error('Failed to persist tick batch', error)
      process.exitCode = 1
    },
  )

  await consumer.connect()
  await consumer.subscribe({
    topic: config.kafkaTopic,
    fromBeginning: false,
  })

  let shutdownPromise: Promise<void> | undefined
  const shutdown = (): Promise<void> => {
    if (shutdownPromise === undefined) {
      shutdownPromise = (async () => {
        await batcher.close()
        await consumer.disconnect()
        await pool.end()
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
    `Persister consuming ${config.kafkaTopic} with group ${config.kafkaGroupId}`,
  )

  await consumer.run({
    autoCommit: false,
    eachMessage: async ({ topic, partition, message }) => {
      await batcher.add({
        tick: parseTick(message.value),
        topic,
        partition,
        offset: message.offset,
      })
    },
  })

}

main().catch((error: unknown) => {
  console.error('Persister failed to start', error)
  process.exitCode = 1
})
