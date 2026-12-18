import type { Redis } from 'ioredis'
import type { Tick } from './tick.js'

const UPDATE_TICK_SCRIPT = `
local processed = redis.call('SET', KEYS[1], '1', 'NX', 'EX', '86400')
if not processed then
  return 0
end

redis.call('SET', KEYS[2], ARGV[4])

local function update_candle(key, bucket, price)
  local current_bucket = redis.call('HGET', key, 'bucket')
  if current_bucket ~= bucket then
    redis.call(
      'HSET', key,
      'open', price,
      'high', price,
      'low', price,
      'close', price,
      'ticks', 1,
      'bucket', bucket
    )
    return
  end

  local high = tonumber(redis.call('HGET', key, 'high') or price)
  local low = tonumber(redis.call('HGET', key, 'low') or price)
  local numeric_price = tonumber(price)
  local ticks = tonumber(redis.call('HGET', key, 'ticks') or '0') + 1

  if numeric_price > high then high = numeric_price end
  if numeric_price < low then low = numeric_price end

  redis.call(
    'HSET', key,
    'high', tostring(high),
    'low', tostring(low),
    'close', price,
    'ticks', ticks
  )
end

update_candle(KEYS[3], ARGV[2], ARGV[1])
update_candle(KEYS[4], ARGV[3], ARGV[1])
return 1
`

function tickIdentity(tick: Tick): string {
  return `${tick.symbol}:${tick.ts}`
}

export class RedisTickWriter {
  constructor(private readonly redis: Redis) {}

  async write(tick: Tick, oneMinuteBucket: number, fiveMinuteBucket: number): Promise<void> {
    const pipeline = this.redis.pipeline()
    pipeline.eval(
      UPDATE_TICK_SCRIPT,
      4,
      `processed:${tickIdentity(tick)}`,
      `latest:${tick.symbol}`,
      `candle:${tick.symbol}:1m`,
      `candle:${tick.symbol}:5m`,
      String(tick.price),
      String(oneMinuteBucket),
      String(fiveMinuteBucket),
      JSON.stringify(tick),
    )

    const results = await pipeline.exec()
    if (results === null) {
      throw new Error('Redis pipeline returned no results')
    }
    const commandError = results.find(([error]) => error)?.[0]
    if (commandError) {
      throw commandError
    }
  }
}
