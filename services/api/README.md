# TickerBoard API

TypeScript HTTP API for querying OHLC history from the Postgres `ticks` table.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `8083` | HTTP server port |
| `POSTGRES_URL` | required | Postgres connection string |
| `CORS_ORIGIN` | `*` | Allowed CORS origin |
| `KAFKA_BROKERS` | required | Comma-separated Kafka brokers |
| `KAFKA_TOPIC` | `rule-changes` | Kafka rule-change topic |
| `MIGRATION_PATH` | `migrations/001_create_rules.sql` | Rules migration path |

## Endpoints

```http
GET /history?symbol=AAPL&interval=1m&limit=200
GET /health
POST /rules
GET /rules?userId=user-1
DELETE /rules/:id
```

`interval` supports `1m`, `5m`, and `1h`. `limit` defaults to 200 and is
capped at 1,000. Invalid query values return HTTP 400.

Rule create and delete operations are validated with Zod and use parameterized
Postgres queries. Successful create/delete operations publish a JSON change
message to the `rule-changes` Kafka topic.

## Commands

```bash
npm install
npm run dev
npm test
npm run build
npm start
```
