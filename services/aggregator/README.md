# TickerBoard Aggregator

Consumes `ticks` from Kafka and maintains latest prices and in-progress OHLC
candles in Redis.

## Redis keys

- `latest:{symbol}`: latest tick price
- `candle:{symbol}:1m`: current 1-minute candle hash
- `candle:{symbol}:5m`: current 5-minute candle hash

Candle hashes contain `open`, `high`, `low`, `close`, `ticks`, and `bucket`.
The `bucket` field is the UTC bucket start in Unix milliseconds.

The service uses a Redis Lua script inside an ioredis pipeline. The script
atomically deduplicates repeated `symbol + ts` ticks, writes the latest price,
and updates both candle hashes. Processed tick identities expire after 24
hours, so a replay after that interval may be aggregated again.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `KAFKA_BROKERS` | required | Comma-separated Kafka brokers |
| `KAFKA_GROUP_ID` | `aggregator` | Kafka consumer group |
| `KAFKA_TOPIC` | `ticks` | Kafka topic to consume |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection URL |
| `HEALTH_PORT` | `8084` | HTTP health endpoint port |

## Commands

```bash
npm install
npm run dev
npm test
npm run build
npm start
```
