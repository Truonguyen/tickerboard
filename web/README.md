# TickerBoard Web

React + TypeScript dashboard for TickerBoard. The initial UI uses local mock
market data so it can be developed before the WebSocket gateway is available.

## Features

- Responsive market index overview
- Searchable watchlist with symbol selection
- Live activity feed
- Live tick table connected to the gateway WebSocket
- Accessible controls and keyboard focus states
- Focused Vitest coverage for watchlist filtering

## Commands

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```

The development server is available at `http://localhost:5173`.

Set `VITE_WS_URL` to change the gateway endpoint. Copy `.env.example` to
`.env.local` for local overrides; the default is `ws://localhost:8080`.

## Data boundaries

The live tick table consumes typed WebSocket messages from the gateway.
The market overview, watchlist, and activity feed remain independent mock
dashboard components until their respective data integrations are added.
