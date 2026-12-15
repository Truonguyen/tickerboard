# TickerBoard Persister

The persister consumes the `ticks` Kafka topic and bulk-inserts the latest
messages into Postgres. It uses the `persister` consumer group.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `KAFKA_BROKERS` | required | Comma-separated Kafka brokers |
| `KAFKA_GROUP_ID` | `persister` | Kafka consumer group |
| `KAFKA_TOPIC` | `ticks` | Kafka topic to consume |
| `POSTGRES_URL` | required | Postgres connection string |
| `BATCH_MAX_MESSAGES` | `1000` | Maximum messages per insert |
| `BATCH_INTERVAL_MS` | `500` | Maximum buffering time |
| `MIGRATION_PATH` | `migrations/001_create_ticks.sql` | SQL migration path |

Kafka offsets are committed only after a batch has been inserted successfully.

## Commands

```bash
npm install
npm run dev
npm test
npm run build
npm start
```
