import type { Pool } from 'pg'
import type { AlertPublisher } from './publisher.js'
import type { Rule } from './rules.js'
import type { Tick } from './tick.js'

export async function triggerRule(
  pool: Pool,
  publisher: AlertPublisher,
  rule: Rule,
  tick: Tick,
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE rules
     SET status = 'triggered', triggered_at = now()
     WHERE id = $1 AND status = 'active'`,
    [rule.id],
  )

  if (result.rowCount !== 1) {
    return false
  }

  await publisher.publish({
    ruleId: rule.id,
    userId: rule.userId,
    symbol: rule.symbol,
    direction: rule.direction,
    threshold: rule.threshold,
    price: tick.price,
    ts: tick.ts,
  })
  return true
}
