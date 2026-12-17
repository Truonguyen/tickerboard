import { createServer } from 'node:http';
import { Kafka } from 'kafkajs';
import { Pool } from 'pg';
import { loadConfig } from './config.js';
import { loadActiveRule, loadActiveRules, } from './database.js';
import { findMatchingRules } from './matching.js';
import { KafkaAlertPublisher } from './publisher.js';
import { parseRuleChange } from './ruleChanges.js';
import { RuleMap } from './rules.js';
import { parseTick } from './tick.js';
import { triggerRule } from './trigger.js';
async function main() {
    const config = loadConfig(process.env);
    const pool = new Pool({ connectionString: config.postgresUrl });
    const ruleMap = new RuleMap();
    ruleMap.load(await loadActiveRules(pool));
    const kafka = new Kafka({
        clientId: 'tickerboard-alerts',
        brokers: config.kafkaBrokers,
    });
    const consumer = kafka.consumer({ groupId: config.kafkaGroupId });
    const producer = kafka.producer();
    const publisher = new KafkaAlertPublisher(producer, config.alertsTopic, config.alertsDlqTopic, config.publishMaxAttempts, config.publishRetryDelayMs);
    let kafkaReady = false;
    const healthServer = createServer(async (request, response) => {
        if (request.method !== 'GET' || request.url !== '/health') {
            response.writeHead(404).end();
            return;
        }
        try {
            await pool.query('SELECT 1');
            const healthy = kafkaReady;
            response.writeHead(healthy ? 200 : 503, {
                'content-type': 'application/json',
            });
            response.end(JSON.stringify({ status: healthy ? 'ok' : 'unavailable' }));
        }
        catch (error) {
            console.error('Alerts health check failed', error);
            response.writeHead(503, { 'content-type': 'application/json' });
            response.end(JSON.stringify({ status: 'unavailable' }));
        }
    });
    healthServer.listen(config.healthPort);
    healthServer.on('error', (error) => {
        console.error('Alerts health server error', error);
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
    await producer.connect();
    await consumer.subscribe({
        topic: config.ticksTopic,
        fromBeginning: false,
    });
    await consumer.subscribe({
        topic: config.ruleChangesTopic,
        fromBeginning: false,
    });
    const shutdown = async () => {
        await consumer.disconnect();
        await producer.disconnect();
        await pool.end();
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
            console.error('Alerts shutdown failed', error);
            process.exitCode = 1;
        });
    });
    process.once('SIGTERM', () => {
        void shutdown().catch((error) => {
            console.error('Alerts shutdown failed', error);
            process.exitCode = 1;
        });
    });
    await consumer.run({
        eachMessage: async ({ topic, message }) => {
            if (topic === config.ruleChangesTopic) {
                const change = parseRuleChange(message.value);
                if (change.type === 'deleted') {
                    ruleMap.delete(change.ruleId);
                    return;
                }
                const rule = await loadActiveRule(pool, change.ruleId);
                if (rule) {
                    ruleMap.add(rule);
                }
                return;
            }
            if (topic !== config.ticksTopic) {
                return;
            }
            const tick = parseTick(message.value);
            const matchingRules = findMatchingRules(ruleMap.get(tick.symbol), tick);
            for (const rule of matchingRules) {
                const triggered = await triggerRule(pool, publisher, rule, tick);
                if (triggered) {
                    ruleMap.delete(rule.id);
                }
            }
        },
    });
    console.log(`Alerts consuming ${config.ticksTopic} and ${config.ruleChangesTopic}; health on :${config.healthPort}/health`);
}
main().catch((error) => {
    console.error('Alerts failed to start', error);
    process.exitCode = 1;
});
