export interface AlertEvent {
  ruleId: string
  userId: string
  symbol: string
  direction: 'above' | 'below'
  threshold: number
  price: number
  ts: number
}

export interface AlertMessage {
  type: 'alert'
  alert: AlertEvent
}

export function parseAlert(value: Buffer | null): AlertEvent {
  if (!value) {
    throw new Error('Alert message has no value')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(value.toString('utf8')) as unknown
  } catch (error) {
    throw new Error('Alert message is not valid JSON', { cause: error })
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('ruleId' in parsed) ||
    typeof parsed.ruleId !== 'string' ||
    !('userId' in parsed) ||
    typeof parsed.userId !== 'string' ||
    !('symbol' in parsed) ||
    typeof parsed.symbol !== 'string' ||
    !('direction' in parsed) ||
    (parsed.direction !== 'above' && parsed.direction !== 'below') ||
    !('threshold' in parsed) ||
    typeof parsed.threshold !== 'number' ||
    !Number.isFinite(parsed.threshold) ||
    !('price' in parsed) ||
    typeof parsed.price !== 'number' ||
    !Number.isFinite(parsed.price) ||
    !('ts' in parsed) ||
    typeof parsed.ts !== 'number' ||
    !Number.isFinite(parsed.ts)
  ) {
    throw new Error('Alert message has an invalid shape')
  }

  return {
    ruleId: parsed.ruleId,
    userId: parsed.userId,
    symbol: parsed.symbol,
    direction: parsed.direction,
    threshold: parsed.threshold,
    price: parsed.price,
    ts: parsed.ts,
  }
}

export function toAlertMessage(alert: AlertEvent): AlertMessage {
  return { type: 'alert', alert }
}
