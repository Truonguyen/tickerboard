# TickerBoard

TickerBoard is a portfolio project for processing live market ticks end to end.
The simulator publishes random-walk prices to Kafka. Independent consumers
persist history, maintain Redis aggregates, evaluate alert rules, and stream
live ticks to a React dashboard.

## What is implemented

| Level | Component | Responsibility |
| --- | --- | --- |
| Ingestion | `services/simulator` | Publishes AAPL, MSFT, NVDA, and TSLA random-walk ticks to `ticks` every 100 ms. |
| Transport | Kafka | Carries ticks and rule-change messages; consumer groups isolate each service. |
| Live delivery | `services/gateway` | Subscribes clients to symbols, sends an in-memory latest-tick snapshot, and broadcasts live ticks over WebSockets. |
| Persistence | `services/persister` | Buffers `ticks`, bulk-inserts them into Postgres, and commits offsets only after successful inserts. |
| Aggregation | `services/aggregator` | Writes `latest:{symbol}` and updates 1m/5m candle hashes in Redis with atomic pipelined Lua updates. |
| Rules and alerts | `services/api` | Stores rules in Postgres and publishes create/delete changes to `rule-changes`. |
| Alert evaluation | `services/alerts` | Loads active rules, consumes `rule-changes`, conditionally triggers rules, publishes alerts, and uses an alerts DLQ after retries. |
| Historical HTTP API | `services/api` | Queries 1m, 5m, and 1h OHLC candles from Postgres and serves rule endpoints. |
| Frontend | `web` | React dashboard with watchlist selection, live ticks, reconnection status, and a `lightweight-charts` candlestick detail view. |

The current Compose stack runs Kafka, Postgres, Redis, the simulator, gateway,
and persister. The API, aggregator, and alerts are standalone services and are
started separately.

## Architecture

```mermaid
flowchart LR
    SIM[Simulator] -->|ticks| K
    K[(Kafka)] -->|gateway group| GW[Gateway]
    K -->|persister group| P[Persister]
    K -->|aggregator group| A[Aggregator]
    K -->|alerts group| AL[Alerts]
    API[API] -->|rule-changes| K
    K -->|rule-changes| AL
    GW -->|WebSocket| WEB[React app]
    P --> PG[(Postgres<br/>ticks + rules)]
    API --> PG
    AL --> PG
    A --> R[(Redis)]
    AL -->|alerts / alerts-dlq| K
    API -->|history| WEB
```

## Tech stack

- **Runtime:** Node.js 20 and TypeScript strict mode
- **Messaging:** Apache Kafka, KafkaJS
- **HTTP/WebSocket:** Express, CORS, Zod, `ws`
- **Data:** Postgres (`pg`), Redis (`ioredis`)
- **Frontend:** React 18, Vite, `lightweight-charts`
- **Infrastructure:** Docker Compose
- **Tests:** Vitest and Testing Library

## Run the full local stack

Prerequisites: Node.js 20, npm, and Docker Desktop with Docker Compose.

From the repository root:

```powershell
docker compose up --build
```

This starts Kafka, Postgres, Redis, the simulator, gateway, and persister.
The simulator starts producing ticks; the gateway streams them; the persister
writes them to Postgres.

In another terminal, start the React app:

```powershell
cd web
npm install
npm run dev
```

Open `http://localhost:5173`. The app connects to `ws://localhost:8080` and
uses `/history` for candles. Its Vite proxy sends history requests to the API
on `localhost:8083`.

Stop the web app with `Ctrl+C`, then stop the Compose stack:

```powershell
docker compose down
```

Use `docker compose down -v` only when you also want to delete the database
and other named-volume data.

## Run standalone services

The API, aggregator, and alerts are not currently part of `docker-compose.yml`.
Start the infrastructure first, then run each service in its own terminal.

Before starting alerts, create its Kafka topics once:

```powershell
docker exec tickerboard-kafka-1 /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --create --topic rule-changes --partitions 1 --replication-factor 1
docker exec tickerboard-kafka-1 /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --create --topic alerts --partitions 1 --replication-factor 1
docker exec tickerboard-kafka-1 /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --create --topic alerts-dlq --partitions 1 --replication-factor 1
```

If a topic already exists, its create command reports that fact and can be
ignored.

### API

```powershell
cd services/api
npm install
$env:KAFKA_BROKERS="localhost:9092"
$env:POSTGRES_URL="postgres://postgres:dev@localhost:5432/tickerboard"
npm run dev
```

The API listens on `localhost:8083`, runs the rules migration at startup,
serves `/history`, `/rules`, and `/health`, and publishes rule changes to
`rule-changes`.

### Aggregator

```powershell
cd services/aggregator
npm install
$env:KAFKA_BROKERS="localhost:9092"
$env:REDIS_URL="redis://localhost:6379"
npm run dev
```

The aggregator listens on `localhost:8084` and maintains latest-price and
in-progress candle keys in Redis.

### Alerts

```powershell
cd services/alerts
npm install
$env:KAFKA_BROKERS="localhost:9092"
$env:POSTGRES_URL="postgres://postgres:dev@localhost:5432/tickerboard"
npm run dev
```

The alerts service listens on `localhost:8085`, consumes `ticks` and
`rule-changes`, and publishes to `alerts` or `alerts-dlq`.

## Service configuration

| Service | Variables |
| --- | --- |
| Simulator | `KAFKA_BROKERS` (default `localhost:9092`), `HEALTH_PORT` (default `8082`) |
| Gateway | `KAFKA_BROKERS`, `KAFKA_GROUP_ID` (default `tickerboard-gateway`), `KAFKA_TOPIC` (default `ticks`), `WS_PORT` (default `8080`) |
| Persister | `KAFKA_BROKERS`, `KAFKA_GROUP_ID` (default `persister`), `KAFKA_TOPIC`, `POSTGRES_URL`, `BATCH_MAX_MESSAGES` (default `1000`), `BATCH_INTERVAL_MS` (default `500`), `MIGRATION_PATH`, `HEALTH_PORT` (default `8081`) |
| API | `KAFKA_BROKERS`, `POSTGRES_URL`, `PORT` (default `8083`), `CORS_ORIGIN` (default `*`), `KAFKA_TOPIC` (default `rule-changes`), `MIGRATION_PATH` |
| Aggregator | `KAFKA_BROKERS`, `KAFKA_GROUP_ID` (default `aggregator`), `KAFKA_TOPIC`, `REDIS_URL`, `HEALTH_PORT` (default `8084`) |
| Alerts | `KAFKA_BROKERS`, `KAFKA_GROUP_ID` (default `alerts`), `TICKS_TOPIC`, `RULE_CHANGES_TOPIC`, `ALERTS_TOPIC`, `ALERTS_DLQ_TOPIC`, `POSTGRES_URL`, `HEALTH_PORT` (default `8085`), `PUBLISH_MAX_ATTEMPTS`, `PUBLISH_RETRY_DELAY_MS` |
| Web | `VITE_WS_URL` (default `ws://localhost:8080`), `VITE_HISTORY_URL` (default `/history`) |

Copy `web/.env.example` to `web/.env.local` for frontend overrides.

## HTTP and WebSocket contracts

- `GET /health` is exposed by every application service.
- `GET /history?symbol=AAPL&interval=1m&limit=200` returns OHLC candles.
  Intervals are `1m`, `5m`, and `1h`; limit defaults to 200 and caps at 1,000.
- `POST /rules`, `GET /rules?userId=...`, and `DELETE /rules/:id` manage
  alert rules.
- Gateway clients send `{"type":"subscribe","symbols":["AAPL","NVDA"]}`.
  The gateway returns the latest known tick for each subscribed symbol, then
  streams live matching ticks.

## Testing and verification

Run the focused suite in each TypeScript package:

```powershell
npm test
npm run build
```

For the frontend, also run:

```powershell
cd web
npm run build
npm run lint
```

The project uses strict TypeScript, parameterized Postgres queries, Zod input
validation, Kafka offset commits only after successful persistence, and
conditional Postgres updates to prevent duplicate alert triggers.
