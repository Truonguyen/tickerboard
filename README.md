# TickerBoard

TickerBoard is a portfolio project for processing live market ticks end to end.
The simulator publishes random-walk prices to Kafka. Independent consumers
persist history, maintain Redis aggregates, evaluate alert rules, and stream
live ticks to a React dashboard.

## What is implemented

| Level | Component | Responsibility |
| --- | --- | --- |
| Ingestion | `services/simulator` | Publishes AAPL, MSFT, NVDA, AMZN, and TSLA random-walk ticks to `ticks` every 100 ms. |
| Transport | Kafka | Carries ticks and rule-change messages; consumer groups isolate each service. |
| Live delivery | `services/gateway` | Subscribes clients to symbols, sends Redis-backed latest-tick snapshots, broadcasts live ticks, and forwards alert events over WebSockets. |
| Persistence | `services/persister` | Buffers `ticks`, bulk-inserts them into Postgres, and commits offsets only after successful inserts. |
| Aggregation | `services/aggregator` | Writes `latest:{symbol}` and updates 1m/5m candle hashes in Redis with atomic pipelined Lua updates. |
| Rules and alerts | `services/api` | Stores rules in Postgres and publishes create/delete changes to `rule-changes`. |
| Alert evaluation | `services/alerts` | Loads active rules, consumes `rule-changes`, conditionally triggers rules, publishes alerts, and uses an alerts DLQ after retries. |
| Historical HTTP API | `services/api` | Queries 1m, 5m, and 1h OHLC candles from Postgres and serves rule endpoints. |
| Frontend | `web` | React dashboard with watchlist selection, live ticks, alert activity, reconnection status, and a `lightweight-charts` candlestick detail view. |

The Compose stack runs Kafka, Postgres, Redis, the simulator, gateway,
persister, API, aggregator, alerts, and web app. A Kafka initialization service
creates the required topics before application services start.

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

The simulator starts producing ticks; the gateway streams them; the persister
writes history; the aggregator maintains Redis candles; and alerts evaluate
rules. Open `http://localhost:5173` for the React app. The app connects to
`ws://localhost:8080` and uses `/history` for candles. The web container proxies
history requests to the API on `localhost:8083`.

Stop the stack:

```powershell
docker compose down
```

Use `docker compose down -v` only when you also want to delete the database
and other named-volume data.

The Compose stack also exposes application health endpoints:

- Web: `http://localhost:5173/health`
- Gateway: `http://localhost:8080/health`
- Persister: `http://localhost:8081/health`
- API: `http://localhost:8083/health`
- Aggregator: `http://localhost:8084/health`
- Alerts: `http://localhost:8085/health`
- Simulator: `http://localhost:8082/health`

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
  streams live matching ticks. Alert events are sent as
  `{"type":"alert","alert":{...}}` to clients subscribed to the alert symbol.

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
