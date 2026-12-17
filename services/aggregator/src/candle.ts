export type CandleInterval = '1m' | '5m'

export interface CandleState {
  open: number
  high: number
  low: number
  close: number
  ticks: number
  bucket: number
}

export interface Tick {
  symbol: string
  price: number
  ts: number
}

const intervalSeconds: Record<CandleInterval, number> = {
  '1m': 60,
  '5m': 300,
}

export function bucketStart(ts: number, interval: CandleInterval): number {
  const seconds = intervalSeconds[interval]
  return Math.floor(ts / (seconds * 1000)) * seconds * 1000
}

export function updateCandle(
  previous: CandleState | null,
  tick: Tick,
  interval: CandleInterval,
): CandleState {
  const bucket = bucketStart(tick.ts, interval)

  if (previous === null || previous.bucket !== bucket) {
    return {
      open: tick.price,
      high: tick.price,
      low: tick.price,
      close: tick.price,
      ticks: 1,
      bucket,
    }
  }

  return {
    ...previous,
    high: Math.max(previous.high, tick.price),
    low: Math.min(previous.low, tick.price),
    close: tick.price,
    ticks: previous.ticks + 1,
  }
}
