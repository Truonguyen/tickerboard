# TickerBoard Web

React + TypeScript dashboard for TickerBoard. The initial UI uses local mock
market data so it can be developed before the WebSocket gateway is available.

## Features

- Responsive market index overview
- Searchable watchlist with symbol selection
- Live activity feed
- Live tick table connected to the gateway WebSocket
- Selected-symbol candlestick detail with historical and live OHLC data
- Watchlist-based symbol subscriptions with exponential reconnect backoff
- Visible connection and disconnected status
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
`.env.local` for local overrides; the defaults are `ws://localhost:8080` and
`/history`. The Vite dev server proxies `/history` to
`http://localhost:8083/history`, where the standalone API service listens.
Production deployments should configure `VITE_HISTORY_URL` or route `/history`
through their reverse proxy.
The development server serves `/health` for a simple HTTP health check.

## Data boundaries

The live table and selected-symbol chart consume typed WebSocket messages from
the gateway. The chart loads historical candles before applying buffered live
ticks; the market overview, watchlist values, and activity feed remain mock
dashboard data.
