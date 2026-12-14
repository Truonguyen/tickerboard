import { Kafka } from 'kafkajs'
import { WebSocketServer } from 'ws'
import { broadcastTick } from './broadcast.js'
import { loadConfig } from './config.js'
import { parseTick } from './tick.js'

async function main(): Promise<void> {
  const config = loadConfig(process.env)
  const kafka = new Kafka({
    clientId: 'tickerboard-gateway',
    brokers: config.kafkaBrokers,
  })
  const consumer = kafka.consumer({ groupId: config.kafkaGroupId })
  const webSocketServer = new WebSocketServer({ port: config.wsPort })

  webSocketServer.on('error', (error) => {
    console.error('WebSocket server error', error)
  })

  await consumer.connect()
  await consumer.subscribe({ topic: config.kafkaTopic, fromBeginning: false })

  await consumer.run({
    eachMessage: async ({ message }) => {
      const tick = parseTick(message.value)
      broadcastTick(webSocketServer.clients, tick, (error) => {
        console.error('Failed to send tick to WebSocket client', error)
      })
    },
  })

  const shutdown = async (): Promise<void> => {
    await consumer.disconnect()
    await new Promise<void>((resolve, reject) => {
      webSocketServer.close((error) => {
        if (error) {
          reject(error)
          return
        }
        resolve()
      })
    })
  }

  process.once('SIGINT', () => {
    void shutdown().catch((error: unknown) => {
      console.error('Gateway shutdown failed', error)
      process.exitCode = 1
    })
  })
  process.once('SIGTERM', () => {
    void shutdown().catch((error: unknown) => {
      console.error('Gateway shutdown failed', error)
      process.exitCode = 1
    })
  })

  console.log(
    `Gateway listening on ws://localhost:${config.wsPort}; consuming ${config.kafkaTopic}`,
  )
}

main().catch((error: unknown) => {
  console.error('Gateway failed to start', error)
  process.exitCode = 1
})
