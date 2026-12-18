import type { Pool } from 'pg'
import type { CandleInterval, HistoryQuery } from './validation.js'

interface HistoryRow {
  bucket_ts: string | number
  open_price: string | number
  high_price: string | number
  low_price: string | number
  close_price: string | number
}

export interface Candle {
  ts: number
  open: number
  high: number
  low: number
  close: number
}

export interface HistoryResponse {
  symbol: string
  interval: CandleInterval
  candles: Candle[]
}

const intervalSql: Record<CandleInterval, string> = {
  '1m': 'minute',
  '5m': '5m',
  '1h': 'hour',
}

export function shapeHistoryResponse(
  rows: HistoryRow[],
  query: HistoryQuery,
): HistoryResponse {
  return {
    symbol: query.symbol,
    interval: query.interval,
    candles: rows.map((row) => ({
      ts: Number(row.bucket_ts),
      open: Number(row.open_price),
      high: Number(row.high_price),
      low: Number(row.low_price),
      close: Number(row.close_price),
    })),
  }
}

export async function queryHistory(
  pool: Pool,
  query: HistoryQuery,
): Promise<HistoryResponse> {
  const result = await pool.query<HistoryRow>(
    `WITH bucketed AS (
       SELECT
         CASE
           WHEN $2 = '5m' THEN
             date_trunc(
               'hour',
               to_timestamp(ts::double precision / 1000.0)
             ) +
             floor(
               extract(
                 minute FROM
                 to_timestamp(ts::double precision / 1000.0)
               ) / 5
             ) * interval '5 minutes'
           ELSE
             date_trunc(
               $2::text,
               to_timestamp(ts::double precision / 1000.0)
             )
         END AS bucket,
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
    [query.symbol, intervalSql[query.interval], query.limit],
  )

  return shapeHistoryResponse(result.rows, query)
}
