import { WebSocket } from 'ws'
import type { Redis } from 'ioredis'
import type { Tick } from './tick.js'
import { parseTick } from './tick.js'

export interface SnapshotClient {
  readyState: number
  send(data: string): void
}

function parseLatestTick(value: string, symbol: string): Tick {
  try {
    const tick = parseTick(value)
    if (tick.symbol !== symbol) {
      throw new Error(`Redis latest tick symbol mismatch: ${tick.symbol}`)
    }
    return tick
  } catch (error) {
    const legacyPrice = Number(value)
    if (value.trim() !== '' && Number.isFinite(legacyPrice)) {
      return { symbol, price: legacyPrice, ts: Date.now() }
    }
    throw error
  }
}

export async function loadLatestTicks(
  redis: Pick<Redis, 'mget'>,
  symbols: Iterable<string>,
): Promise<Map<string, Tick>> {
  const symbolList = Array.from(new Set(symbols))
  if (symbolList.length === 0) {
    return new Map()
  }

  const values = await redis.mget(
    ...symbolList.map((symbol) => `latest:${symbol}`),
  )
  const latestTicks = new Map<string, Tick>()

  for (const [index, symbol] of symbolList.entries()) {
    const value = values[index]
    if (value !== null && value !== undefined) {
      latestTicks.set(symbol, parseLatestTick(value, symbol))
    }
  }

  return latestTicks
}

export function sendSnapshot(
  client: SnapshotClient,
  symbols: Iterable<string>,
  latestTicks: ReadonlyMap<string, Tick>,
  onError: (error: unknown) => void,
): void {
  if (client.readyState !== WebSocket.OPEN) {
    return
  }

  for (const symbol of symbols) {
    const tick = latestTicks.get(symbol)
    if (!tick) {
      continue
    }

    try {
      client.send(JSON.stringify(tick))
    } catch (error) {
      onError(error)
    }
  }
}
