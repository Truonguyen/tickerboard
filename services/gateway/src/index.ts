import { createServer } from 'node:http'
import { Kafka } from 'kafkajs'
import { WebSocket, WebSocketServer } from 'ws'
import { broadcastTick } from './broadcast.js'
import { loadConfig } from './config.js'
import { sendSnapshot } from './snapshot.js'
import { parseTick } from './tick.js'
import { parseSubscribeMessage } from './subscriptions.js'

async function main(): Promise<void> {
  const config = loadConfig(process.env)
  const kafka = new Kafka({
    clientId: 'tickerboard-gateway',
    brokers: config.kafkaBrokers,
  })
  const consumer = kafka.consumer({ groupId: config.kafkaGroupId })
  let kafkaReady = false
  const healthServer = createServer((request, response) => {
    if (request.method !== 'GET' || request.url !== '/health') {
      response.writeHead(404).end()
      return
    }

    const healthy = kafkaReady
    response.writeHead(healthy ? 200 : 503, {
      'content-type': 'application/json',
    })
    response.end(JSON.stringify({ status: healthy ? 'ok' : 'unavailable' }))
  })
  const webSocketServer = new WebSocketServer({ noServer: true })
  const subscriptions = new Map<WebSocket, Set<string>>()
  const latestTicks = new Map<string, ReturnType<typeof parseTick>>()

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
      sendSnapshot(client, symbols, latestTicks, (error) => {
        console.error('Failed to send tick snapshot to WebSocket client', error)
      })
    })
    client.on('close', () => subscriptions.delete(client))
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

  await consumer.run({
    eachMessage: async ({ message }) => {
      const tick = parseTick(message.value)
      latestTicks.set(tick.symbol, tick)
      broadcastTick(webSocketServer.clients, tick, subscriptions, (error) => {
        console.error('Failed to send tick to WebSocket client', error)
      })
    },
  })

  const shutdown = async (): Promise<void> => {
    await consumer.disconnect()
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
    `Gateway listening on ws://localhost:${config.wsPort} and /health; consuming ${config.kafkaTopic}`,
  )
}

main().catch((error: unknown) => {
  console.error('Gateway failed to start', error)
  process.exitCode = 1
})
