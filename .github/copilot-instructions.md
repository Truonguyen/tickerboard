# TickerBoard

Real-time market data platform. Portfolio project, so code should be clean,
well-structured, tested, and easy for me to explain in interviews.

## Architecture
Simulator -> Kafka (topic: ticks) -> consumers:
  - Aggregator: builds 1m/5m OHLC candles, caches latest price in Redis
  - Alert engine: evaluates user rules per tick, idempotent, dead-letter queue
  - Persister: writes history and users to PostgreSQL
  - WebSocket gateway: fans out live updates to clients
Web client (React) connects to the gateway over WebSockets.

## Stack
- Backend: Node.js 20 + TypeScript (strict mode), kafkajs, ws, pg, ioredis
- Frontend: React + TypeScript, virtualized list for 1000+ symbols
- Infra: Docker Compose locally (Kafka, Postgres, Redis); later Terraform + AWS
- CI/CD: GitHub Actions
- Observability: Prometheus + Grafana
- Tests: Vitest for backend, Jest or Karma for frontend, k6 for load tests

## Repo layout
services/simulator, services/gateway, services/aggregator,
services/alerts, services/persister, web/, infra/

## Conventions
- TypeScript strict, no `any`
- Small modules, shared types in a `packages/shared` folder
- Config via environment variables
- Every service gets a README and a Dockerfile
- Explain non-obvious design decisions in comments

## Current state
The `docker-compose.yml` stack runs Kafka, Postgres, Redis, simulator,
gateway, persister, API, aggregator, alerts, and web app. A Kafka init service
creates the required topics before application services start.
The simulator publishes random-walk ticks to the `ticks` topic, and the tick
flow from the simulator through Kafka has been verified.
React initial UI is complete in `web/`: responsive market overview,
searchable watchlist, live activity feed, mock market data, and focused
Vitest coverage. The gateway service consumes `ticks` from Kafka and broadcasts
them to WebSocket clients. The React app connects to the gateway and renders
the latest tick per symbol in a live table, subscribes to its watchlist symbols,
and reconnects with exponential backoff. The gateway reads Redis-backed latest
tick snapshots for subscribed symbols before streaming live updates and forwards
alert events over the same WebSocket connection.
The persister service consumes `ticks` with the `persister` consumer group,
bulk-inserts buffered ticks into Postgres, and commits Kafka offsets only after
successful inserts. On graceful shutdown, it pauses intake, drains in-flight
messages, and flushes before stopping its Kafka consumer. Simulator, gateway,
persister, and web app expose
`/health` endpoints; Compose also has health checks for its infrastructure
services. The persister exposes `GET /history` for 1m/5m OHLC candles. The
React client includes a selected-symbol candlestick detail view using
`lightweight-charts`; it loads history before applying buffered live ticks and
supports switching intervals.
The `services/api` HTTP service exposes validated 1m/5m/1h OHLC
history queries from Postgres with CORS and `/health`. The React detail view
fetches `/history` from that API, loads candles before applying live ticks,
and ignores stale responses after a symbol switch.
The API also stores alert rules in Postgres and publishes create/delete changes
to the `rule-changes` Kafka topic.
The `services/aggregator` consumes `ticks`, writes latest prices to
Redis, maintains 1m/5m candle hashes with pipelined atomic updates, and exposes
`/health`.
The `services/alerts` consumes `ticks` and `rule-changes`, loads
active rules from Postgres, atomically prevents duplicate triggers, publishes
alert events with retry/DLQ handling, and exposes `/health`.
The React activity panel renders live alert events delivered by the gateway.