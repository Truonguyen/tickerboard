import type { AlertEvent } from './types'

export function parseAlert(message: string): AlertEvent | null {
  let parsed: unknown

  try {
    parsed = JSON.parse(message) as unknown
  } catch {
    throw new Error('Received an alert that was not valid JSON')
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('type' in parsed) ||
    parsed.type !== 'alert'
  ) {
    return null
  }

  if (
    !('alert' in parsed) ||
    typeof parsed.alert !== 'object' ||
    parsed.alert === null ||
    !('ruleId' in parsed.alert) ||
    typeof parsed.alert.ruleId !== 'string' ||
    !('userId' in parsed.alert) ||
    typeof parsed.alert.userId !== 'string' ||
    !('symbol' in parsed.alert) ||
    typeof parsed.alert.symbol !== 'string' ||
    !('direction' in parsed.alert) ||
    (parsed.alert.direction !== 'above' &&
      parsed.alert.direction !== 'below') ||
    !('threshold' in parsed.alert) ||
    typeof parsed.alert.threshold !== 'number' ||
    !Number.isFinite(parsed.alert.threshold) ||
    !('price' in parsed.alert) ||
    typeof parsed.alert.price !== 'number' ||
    !Number.isFinite(parsed.alert.price) ||
    !('ts' in parsed.alert) ||
    typeof parsed.alert.ts !== 'number' ||
    !Number.isFinite(parsed.alert.ts)
  ) {
    throw new Error('Received an alert with an invalid shape')
  }

  return {
    ruleId: parsed.alert.ruleId,
    userId: parsed.alert.userId,
    symbol: parsed.alert.symbol,
    direction: parsed.alert.direction,
    threshold: parsed.alert.threshold,
    price: parsed.alert.price,
    ts: parsed.alert.ts,
  }
}
