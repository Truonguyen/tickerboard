import { Kafka } from 'kafkajs';
import { Pool } from 'pg';
import { createApiApp } from './app.js';
import { loadConfig } from './config.js';
import { runMigration } from './migrate.js';
import { KafkaRuleChangePublisher } from './publisher.js';
async function main() {
    const config = loadConfig(process.env);
    const pool = new Pool({ connectionString: config.postgresUrl });
    await runMigration(pool, config.migrationPath);
    const kafka = new Kafka({
        clientId: 'tickerboard-api',
        brokers: config.kafkaBrokers,
    });
    const producer = kafka.producer();
    await producer.connect();
    const rulePublisher = new KafkaRuleChangePublisher(producer, config.kafkaTopic);
    const app = createApiApp({
        pool,
        corsOrigin: config.corsOrigin,
        rulePublisher,
    });
    const server = app.listen(config.port, () => {
        console.log(`API listening on :${config.port}`);
    });
    const shutdown = async () => {
        await new Promise((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve();
            });
        });
        await pool.end();
        await producer.disconnect();
    };
    process.once('SIGINT', () => {
        void shutdown().catch((error) => {
            console.error('API shutdown failed', error);
            process.exitCode = 1;
        });
    });
    process.once('SIGTERM', () => {
        void shutdown().catch((error) => {
            console.error('API shutdown failed', error);
            process.exitCode = 1;
        });
    });
}
main().catch((error) => {
    console.error('API failed to start', error);
    process.exitCode = 1;
});
