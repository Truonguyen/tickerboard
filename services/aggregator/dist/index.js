import { createServer } from 'node:http';
import { Redis } from 'ioredis';
import { Kafka } from 'kafkajs';
import { bucketStart } from './candle.js';
import { loadConfig } from './config.js';
import { RedisTickWriter } from './redis.js';
import { parseTick } from './tick.js';
async function main() {
    const config = loadConfig(process.env);
    const redis = new Redis(config.redisUrl);
    const writer = new RedisTickWriter(redis);
    const kafka = new Kafka({
        clientId: 'tickerboard-aggregator',
        brokers: config.kafkaBrokers,
    });
    const consumer = kafka.consumer({ groupId: config.kafkaGroupId });
    let kafkaReady = false;
    const healthServer = createServer(async (request, response) => {
        if (request.method !== 'GET' || request.url !== '/health') {
            response.writeHead(404).end();
            return;
        }
        try {
            await redis.ping();
            const healthy = kafkaReady;
            response.writeHead(healthy ? 200 : 503, {
                'content-type': 'application/json',
            });
            response.end(JSON.stringify({ status: healthy ? 'ok' : 'unavailable' }));
        }
        catch (error) {
            console.error('Aggregator health check failed', error);
            response.writeHead(503, { 'content-type': 'application/json' });
            response.end(JSON.stringify({ status: 'unavailable' }));
        }
    });
    healthServer.listen(config.healthPort);
    healthServer.on('error', (error) => {
        console.error('Aggregator health server error', error);
    });
    consumer.on(consumer.events.GROUP_JOIN, () => {
        kafkaReady = true;
    });
    consumer.on(consumer.events.DISCONNECT, () => {
        kafkaReady = false;
    });
    consumer.on(consumer.events.CRASH, () => {
        kafkaReady = false;
    });
    await consumer.connect();
    await consumer.subscribe({ topic: config.kafkaTopic, fromBeginning: false });
    const shutdown = async () => {
        await consumer.disconnect();
        await redis.quit();
        await new Promise((resolve, reject) => {
            healthServer.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve();
            });
        });
    };
    process.once('SIGINT', () => {
        void shutdown().catch((error) => {
            console.error('Aggregator shutdown failed', error);
            process.exitCode = 1;
        });
    });
    process.once('SIGTERM', () => {
        void shutdown().catch((error) => {
            console.error('Aggregator shutdown failed', error);
            process.exitCode = 1;
        });
    });
    await consumer.run({
        eachMessage: async ({ message }) => {
            const tick = parseTick(message.value);
            await writer.write(tick, bucketStart(tick.ts, '1m'), bucketStart(tick.ts, '5m'));
        },
    });
    console.log(`Aggregator consuming ${config.kafkaTopic} with group ${config.kafkaGroupId}; health on :${config.healthPort}/health`);
}
main().catch((error) => {
    console.error('Aggregator failed to start', error);
    process.exitCode = 1;
});
