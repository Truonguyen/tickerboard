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
| `HEALTH_PORT` | `8081` | HTTP health endpoint port |

Kafka offsets are committed only after a batch has been inserted successfully.
Failed inserts are retried with exponential backoff starting at 500 ms and
capped at 30 seconds; messages remain buffered and intake applies backpressure
at the batch limit while a flush is in progress.
On graceful shutdown, intake pauses and in-flight messages are drained before
the final batch flush and consumer stop.
`GET /health` reports ready only when Kafka has assigned the consumer group and
Postgres responds to a `SELECT 1` check.

## Tick history API

```http
GET /history?symbol=AAPL&interval=1m&limit=200
```

`interval` supports `1m` and `5m`; `limit` defaults to 200 and is capped at
1,000. The response returns newest candles first, with `ts` as the UTC bucket
start in Unix milliseconds:

```json
{
  "symbol": "AAPL",
  "interval": "1m",
  "candles": [
    { "ts": 1734307200000, "open": 189.2, "high": 189.3, "low": 189.1, "close": 189.25 }
  ]
}
```

## Commands

```bash
npm install
npm run dev
npm test
npm run build
npm start
```
