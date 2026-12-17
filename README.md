# TickerBoard

TickerBoard is a real-time market data platform. A simulator publishes
random-walk ticks to Kafka, the gateway consumes them and broadcasts them over
WebSockets, and the React app renders the latest tick for each symbol in a live
table.

## Tech stack

- **Backend:** Node.js 20, TypeScript, KafkaJS, `ws`
- **Frontend:** React 18, TypeScript, Vite
- **Infrastructure:** Docker Compose, Apache Kafka, Postgres, Redis
- **Testing:** Vitest and Testing Library

## Architecture

```mermaid
flowchart LR
    SIM[Tick simulator] -->|publish ticks| KAFKA[(Kafka<br/>ticks topic)]
    KAFKA -->|gateway consumer group| GW[WebSocket gateway]
    GW -->|WebSocket :8080| WEB[React web app]
    KAFKA -->|persister consumer group| PERS[Persister]
    PERS -->|bulk insert| PG[(Postgres<br/>ticks table)]
    REDIS[(Redis<br/>reserved for caching)]
```

The gateway and persister independently consume the same Kafka topic using
separate consumer groups. Redis is included in the local stack but is not yet
used by an implemented service.

## Run locally

Prerequisites: Node.js 20, npm, and Docker Desktop with Docker Compose.

1. From the repository root, start Kafka, Postgres, Redis, the simulator, gateway,
and persister:

```text
docker compose up --build
```

2. In another terminal, start the web app:

```powershell
cd web
npm install
npm run dev
```

Open `http://localhost:5173`. The app connects to `ws://localhost:8080` by
default and subscribes to the watchlist symbols. Health endpoints are available
at `http://localhost:8080/health` (gateway), `http://localhost:8081/health`
(persister), `http://localhost:8082/health` (simulator), and
`http://localhost:5173/health` (web app). Kafka, Postgres, and Redis have
Docker-native health checks. Stop the web app with `Ctrl+C`, then stop Docker
with:

```text
docker compose down
```

## Useful commands

```powershell
# React app
cd web
npm test
npm run lint
npm run build

# Gateway
cd services/gateway
npm test
npm run build
```
