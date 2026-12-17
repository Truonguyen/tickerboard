import type { CandlestickData, UTCTimestamp } from 'lightweight-charts'
import type { Tick } from './types'

export type CandleInterval = '1m' | '5m'

export interface HistoricalCandle {
  ts: number
  open: number
  high: number
  low: number
  close: number
}

export type ChartCandle = CandlestickData<UTCTimestamp>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isHistoricalCandle(value: unknown): value is HistoricalCandle {
  if (!isRecord(value)) return false
  const { ts, open, high, low, close } = value
  return (
    typeof ts === 'number' &&
    Number.isFinite(ts) &&
    typeof open === 'number' &&
    Number.isFinite(open) &&
    typeof high === 'number' &&
    Number.isFinite(high) &&
    typeof low === 'number' &&
    Number.isFinite(low) &&
    typeof close === 'number' &&
    Number.isFinite(close) &&
    high >= Math.max(open, low, close) &&
    low <= Math.min(open, high, close)
  )
}

export function parseHistoryResponse(
  value: unknown,
  expectedSymbol: string,
  expectedInterval: CandleInterval,
): HistoricalCandle[] {
  if (
    !isRecord(value) ||
    value.symbol !== expectedSymbol ||
    value.interval !== expectedInterval ||
    !Array.isArray(value.candles) ||
    !value.candles.every(isHistoricalCandle)
  ) {
    throw new Error('History response has an invalid shape')
  }

  return [...value.candles].sort((left, right) => left.ts - right.ts)
}

export function toChartCandle(
  candle: HistoricalCandle,
  interval: CandleInterval,
): ChartCandle {
  const intervalSeconds = interval === '1m' ? 60 : 300
  const time =
    Math.floor(candle.ts / (intervalSeconds * 1000)) * intervalSeconds

  return {
    time: time as UTCTimestamp,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close,
  }
}

export function applyTickToCandle(
  previous: ChartCandle | null,
  tick: Tick,
  interval: CandleInterval,
): ChartCandle | null {
  if (!Number.isFinite(tick.ts) || !Number.isFinite(tick.price)) {
    return previous
  }

  const intervalSeconds = interval === '1m' ? 60 : 300
  const bucket =
    Math.floor(tick.ts / (intervalSeconds * 1000)) * intervalSeconds
  const time = bucket as UTCTimestamp

  if (previous && time < previous.time) {
    return previous
  }

  if (previous && time === previous.time) {
    return {
      ...previous,
      high: Math.max(previous.high, tick.price),
      low: Math.min(previous.low, tick.price),
      close: tick.price,
    }
  }

  return {
    time,
    open: tick.price,
    high: tick.price,
    low: tick.price,
    close: tick.price,
  }
}
