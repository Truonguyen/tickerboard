# TickerBoard Simulator

Publishes random-walk price ticks for AAPL, MSFT, NVDA, and TSLA to the Kafka
`ticks` topic every 100 ms.

## Configuration

- `KAFKA_BROKERS`: comma-separated Kafka broker addresses
  (defaults to `localhost:9092`)
- `HEALTH_PORT`: HTTP health endpoint port (defaults to `8082`)

`GET /health` reports healthy after the simulator has successfully published
recent ticks.

## Run locally

```bash
npm install
npm start
```
