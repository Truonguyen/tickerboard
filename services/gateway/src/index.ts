import { createServer } from 'node:http'
import { Redis } from 'ioredis'
import { Kafka } from 'kafkajs'
import { WebSocket, WebSocketServer } from 'ws'
import { parseAlert } from './alert.js'
import { broadcastTick } from './broadcast.js'
import { broadcastAlert } from './broadcastAlert.js'
import { loadConfig } from './config.js'
import { loadLatestTicks, sendSnapshot } from './snapshot.js'
import { parseTick } from './tick.js'
import { parseSubscribeMessage } from './subscriptions.js'

async function main(): Promise<void> {
  const config = loadConfig(process.env)
  const redis = new Redis(config.redisUrl)
  const kafka = new Kafka({
    clientId: 'tickerboard-gateway',
    brokers: config.kafkaBrokers,
  })
  const consumer = kafka.consumer({ groupId: config.kafkaGroupId })
  let kafkaReady = false
  const healthServer = createServer(async (request, response) => {
    if (request.method !== 'GET' || request.url !== '/health') {
      response.writeHead(404).end()
      return
    }

    try {
      await redis.ping()
      const healthy = kafkaReady
      response.writeHead(healthy ? 200 : 503, {
        'content-type': 'application/json',
      })
      response.end(JSON.stringify({ status: healthy ? 'ok' : 'unavailable' }))
    } catch (error) {
      console.error('Gateway health check failed', error)
      response.writeHead(503, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ status: 'unavailable' }))
    }
  })
  const webSocketServer = new WebSocketServer({ noServer: true })
  const subscriptions = new Map<WebSocket, Set<string>>()
  const snapshotPending = new Set<WebSocket>()
  const pendingTicks = new Map<WebSocket, ReturnType<typeof parseTick>[]>()

  webSocketServer.on('error', (error) => {
    console.error('WebSocket server error', error)
  })

  webSocketServer.on('connection', (client) => {
    subscriptions.set(client, new Set())
    client.on('message', (data, isBinary) => {
      if (isBinary) {
        client.send(JSON.stringify({
          type: 'error',
          message: 'Subscribe messages must be text JSON',
        }))
        return
      }

      const symbols = parseSubscribeMessage(data.toString())
      if (symbols === null) {
        client.send(JSON.stringify({
          type: 'error',
          message: 'Expected { "type": "subscribe", "symbols": string[] }',
        }))
        return
      }

      subscriptions.set(client, new Set(symbols))
      snapshotPending.add(client)
      pendingTicks.set(client, [])
      void loadLatestTicks(redis, symbols)
        .then((latestTicks) => {
          sendSnapshot(client, symbols, latestTicks, (error) => {
            console.error(
              'Failed to send tick snapshot to WebSocket client',
              error,
            )
          })
        })
        .catch((error: unknown) => {
          console.error('Failed to load tick snapshot from Redis', error)
        })
        .finally(() => {
          snapshotPending.delete(client)
          const queuedTicks = pendingTicks.get(client) ?? []
          pendingTicks.delete(client)
          for (const tick of queuedTicks) {
            broadcastTick(
              [client],
              tick,
              subscriptions,
              (error) => {
                console.error('Failed to send queued tick', error)
              },
            )
          }
        })
    })
    client.on('close', () => {
      subscriptions.delete(client)
      snapshotPending.delete(client)
      pendingTicks.delete(client)
    })
  })

  healthServer.on('upgrade', (request, socket, head) => {
    if (request.url !== '/') {
      socket.destroy()
      return
    }

    webSocketServer.handleUpgrade(request, socket, head, (client) => {
      webSocketServer.emit('connection', client, request)
    })
  })

  healthServer.listen(config.wsPort)
  healthServer.on('error', (error) => {
    console.error('Gateway HTTP server error', error)
  })

  consumer.on(consumer.events.GROUP_JOIN, () => {
    kafkaReady = true
  })
  consumer.on(consumer.events.DISCONNECT, () => {
    kafkaReady = false
  })
  consumer.on(consumer.events.CRASH, () => {
    kafkaReady = false
  })

  await consumer.connect()
  await consumer.subscribe({ topic: config.kafkaTopic, fromBeginning: false })
  await consumer.subscribe({
    topic: config.alertsTopic,
    fromBeginning: false,
  })

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      if (topic === config.alertsTopic) {
        const alert = parseAlert(message.value)
        broadcastAlert(
          webSocketServer.clients,
          alert,
          subscriptions,
          (error) => {
            console.error('Failed to send alert to WebSocket client', error)
          },
        )
        return
      }

      const tick = parseTick(message.value)
      for (const client of webSocketServer.clients) {
        if (snapshotPending.has(client)) {
          pendingTicks.get(client)?.push(tick)
          continue
        }

        broadcastTick([client], tick, subscriptions, (error) => {
          console.error('Failed to send tick to WebSocket client', error)
        })
      }
    },
  })

  const shutdown = async (): Promise<void> => {
    await consumer.disconnect()
    await redis.quit()
    for (const client of webSocketServer.clients) {
      client.close()
    }
    await new Promise<void>((resolve, reject) => {
      webSocketServer.close((webSocketError) => {
        if (webSocketError) {
          reject(webSocketError)
          return
        }
        healthServer.close((httpError) => {
          if (httpError) {
            reject(httpError)
            return
          }
          resolve()
        })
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
    `Gateway listening on ws://localhost:${config.wsPort} and /health; consuming ${config.kafkaTopic} and ${config.alertsTopic}`,
  )
}

main().catch((error: unknown) => {
  console.error('Gateway failed to start', error)
  process.exitCode = 1
})
