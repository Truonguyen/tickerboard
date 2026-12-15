import type { Pool } from 'pg'
import type { Tick } from './tick.js'

export async function insertTicks(
  pool: Pool,
  ticks: Tick[],
): Promise<void> {
  if (ticks.length === 0) {
    return
  }

  const values: (string | number)[] = []
  const placeholders: string[] = []

  ticks.forEach((tick, index) => {
    const offset = index * 3
    placeholders.push(
      `($${offset + 1}, $${offset + 2}, $${offset + 3})`,
    )
    values.push(tick.symbol, tick.price, tick.ts)
  })

  await pool.query(
    `INSERT INTO ticks (symbol, price, ts) VALUES ${placeholders.join(', ')}`,
    values,
  )
}
