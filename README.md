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

The current local flow is:

```text
Simulator -> Kafka (ticks topic) -> Gateway -> WebSocket -> React app
                                  -> Persister -> Postgres
```

Postgres stores the persisted ticks. Redis is included in the local stack for
planned caching services.

## Run locally

Prerequisites:

- Node.js 20
- npm
- Docker Desktop with Docker Compose

From the repository root, start Kafka, Postgres, Redis, and the gateway:

```powershell
docker compose up --build
```

In a second terminal, start the tick simulator:

```powershell
cd services/simulator
npm install
npx tsx src/index.ts
```

In a third terminal, start the React app:

```powershell
cd web
npm install
npm run dev
```

Open `http://localhost:5173`. The app connects to
`ws://localhost:8080` by default.

To use another gateway URL, create `web/.env.local`:

```env
VITE_WS_URL=ws://localhost:8080
```

Stop the simulator and React dev server with `Ctrl+C`. Stop the Docker stack
with:

```powershell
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
