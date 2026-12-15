const consumer = kafka.consumer({ groupId: config.kafkaGroupId })export interface Tick {
  symbol: string
  price: number
  ts: number
}

export function parseTick(value: Buffer | null): Tick {
  if (!value) {
    throw new Error('Tick message has no value')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(value.toString('utf8')) as unknown
  } catch (error) {
    throw new Error('Tick message is not valid JSON', { cause: error })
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
    throw new Error('Tick message has an invalid shape')
  }

  return {
    symbol: parsed.symbol,
    price: parsed.price,
    ts: parsed.ts,
  }
}
