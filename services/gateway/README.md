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

Clients can subscribe to only the symbols they need by sending:

```json
{"type":"subscribe","symbols":["AAPL","NVDA"]}
```

Symbols are trimmed and uppercased. An empty list subscribes to no symbols.
New clients receive no ticks until they subscribe.
When a client subscribes, the gateway sends its latest in-memory tick for each
subscribed symbol that has been seen, followed by live ticks for that symbol.
`GET http://localhost:8080/health` reports healthy after the Kafka consumer
has joined its group.
