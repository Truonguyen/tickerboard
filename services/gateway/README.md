# TickerBoard Gateway

The gateway consumes ticks from Kafka and broadcasts each tick as JSON to all
connected WebSocket clients.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `KAFKA_BROKERS` | required | Comma-separated Kafka brokers |
| `KAFKA_GROUP_ID` | `tickerboard-gateway` | Kafka consumer group |
| `KAFKA_TOPIC` | `ticks` | Kafka topic to consume |
| `WS_PORT` | `8080` | WebSocket server port |

## Commands

```bash
npm install
npm run dev
npm test
npm run build
npm start
```

The WebSocket endpoint is `ws://localhost:8080`.
