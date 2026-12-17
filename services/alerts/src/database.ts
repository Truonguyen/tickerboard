import type { Pool } from 'pg'
import type { Rule, RuleDirection } from './rules.js'

interface RuleRow {
  id: string
  user_id: string
  symbol: string
  direction: RuleDirection
  threshold: string | number
}

function shapeRule(row: RuleRow): Rule {
  return {
    id: row.id,
    userId: row.user_id,
    symbol: row.symbol,
    direction: row.direction,
    threshold: Number(row.threshold),
  }
}

export async function loadActiveRules(pool: Pool): Promise<Rule[]> {
  const result = await pool.query<RuleRow>(
    `SELECT id, user_id, symbol, direction, threshold
     FROM rules
     WHERE status = 'active'`,
  )
  return result.rows.map(shapeRule)
}

export async function loadActiveRule(
  pool: Pool,
  ruleId: string,
): Promise<Rule | null> {
  const result = await pool.query<RuleRow>(
    `SELECT id, user_id, symbol, direction, threshold
     FROM rules
     WHERE id = $1 AND status = 'active'`,
    [ruleId],
  )
  const row = result.rows[0]
  return row ? shapeRule(row) : null
}
