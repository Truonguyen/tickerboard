# TickerBoard Alerts

Consumes ticks and evaluates active alert rules loaded from Postgres.

## Behavior

- Loads active rules from Postgres at startup.
- Consumes `rule-changes` to add created rules and remove deleted rules.
- Matches each tick against rules for that symbol.
- Atomically updates a rule to `triggered` only when it is still active.
- Publishes an alert event only after one row was updated.
- Retries failed alert publishes with exponential backoff, then sends the event
  to `alerts-dlq`.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `KAFKA_BROKERS` | required | Comma-separated Kafka brokers |
| `KAFKA_GROUP_ID` | `alerts` | Tick consumer group |
| `TICKS_TOPIC` | `ticks` | Tick topic |
| `RULE_CHANGES_TOPIC` | `rule-changes` | Rule-change topic |
| `ALERTS_TOPIC` | `alerts` | Alert event topic |
| `ALERTS_DLQ_TOPIC` | `alerts-dlq` | Failed alert topic |
| `POSTGRES_URL` | required | Postgres connection string |
| `HEALTH_PORT` | `8085` | HTTP health endpoint port |
| `PUBLISH_MAX_ATTEMPTS` | `3` | Alert publish attempts |
| `PUBLISH_RETRY_DELAY_MS` | `500` | Initial publish retry delay |

## Commands

```bash
npm install
npm run dev
npm test
npm run build
npm start
```
