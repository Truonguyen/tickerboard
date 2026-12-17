import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Pool } from 'pg'

const MAX_HISTORY_LIMIT = 1000

export type CandleInterval = '1m' | '5m'

export interface HistoryQuery {
  symbol: string
  interval: CandleInterval
  intervalSql: string
  limit: number
}

interface HistoryRow {
  bucket_ts: string
  open_price: number | string
  high_price: number | string
  low_price: number | string
  close_price: number | string
}

export function parseHistoryQuery(url: URL): HistoryQuery | string {
  const rawSymbol = url.searchParams.get('symbol')
  if (!rawSymbol || !/^[a-zA-Z0-9.^_-]{1,20}$/.test(rawSymbol)) {
    return 'symbol is required and must be a valid ticker symbol'
  }

  const interval = url.searchParams.get('interval')
  if (interval !== '1m' && interval !== '5m') {
    return 'interval must be 1m or 5m'
  }

  const rawLimit = url.searchParams.get('limit') ?? '200'
  const limit = Number(rawLimit)
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > MAX_HISTORY_LIMIT
  ) {
    return `limit must be an integer between 1 and ${MAX_HISTORY_LIMIT}`
  }

  return {
    symbol: rawSymbol.toUpperCase(),
    interval,
    intervalSql: interval === '1m' ? '1 minute' : '5 minutes',
    limit,
  }
}

export async function handleHistoryRequest(
  request: IncomingMessage,
  response: ServerResponse,
  pool: Pool,
): Promise<boolean> {
  const url = new URL(request.url ?? '/', 'http://localhost')
  if (url.pathname !== '/history') {
    return false
  }

  if (request.method !== 'GET') {
    response.writeHead(405, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ error: 'method not allowed' }))
    return true
  }

  const query = parseHistoryQuery(url)
  if (typeof query === 'string') {
    response.writeHead(400, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ error: query }))
    return true
  }

  try {
    const result = await pool.query<HistoryRow>(
      `WITH bucketed AS (
         SELECT
           date_bin(
             $2::interval,
             to_timestamp(ts::double precision / 1000.0),
             'epoch'::timestamptz
           ) AS bucket,
           price,
           ts,
           ctid
         FROM ticks
         WHERE symbol = $1
       ),
       ranked AS (
         SELECT
           bucket,
           price,
           row_number() OVER (
             PARTITION BY bucket
             ORDER BY ts ASC, ctid ASC
           ) AS first_tick,
           row_number() OVER (
             PARTITION BY bucket
             ORDER BY ts DESC, ctid DESC
           ) AS last_tick
         FROM bucketed
       )
       SELECT
         floor(extract(epoch FROM bucket) * 1000)::bigint AS bucket_ts,
         max(price) FILTER (WHERE first_tick = 1) AS open_price,
         max(price) AS high_price,
         min(price) AS low_price,
         max(price) FILTER (WHERE last_tick = 1) AS close_price
       FROM ranked
       GROUP BY bucket
       ORDER BY bucket DESC
       LIMIT $3`,
      [query.symbol, query.intervalSql, query.limit],
    )

    const candles = result.rows.map((row) => ({
      ts: Number(row.bucket_ts),
      open: Number(row.open_price),
      high: Number(row.high_price),
      low: Number(row.low_price),
      close: Number(row.close_price),
    }))

    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(
      JSON.stringify({
        symbol: query.symbol,
        interval: query.interval,
        candles,
      }),
    )
  } catch (error) {
    console.error('Failed to query tick history', error)
    response.writeHead(500, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ error: 'failed to query tick history' }))
  }

  return true
}
