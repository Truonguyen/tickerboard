import type { Tick } from './types'

export function parseTick(message: string): Tick {
  let parsed: unknown

  try {
    parsed = JSON.parse(message) as unknown
  } catch {
    throw new Error('Received a tick that was not valid JSON')
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('symbol' in parsed) ||
    typeof parsed.symbol !== 'string' ||
    !('price' in parsed) ||
    typeof parsed.price !== 'number' ||
    !Number.isFinite(parsed.price) ||
    !('ts' in parsed) ||
    typeof parsed.ts !== 'number' ||
    !Number.isFinite(parsed.ts)
  ) {
    throw new Error('Received a tick with an invalid shape')
  }

  return {
    symbol: parsed.symbol,
    price: parsed.price,
    ts: parsed.ts,
  }
}
