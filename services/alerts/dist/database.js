function shapeRule(row) {
    return {
        id: row.id,
        userId: row.user_id,
        symbol: row.symbol,
        direction: row.direction,
        threshold: Number(row.threshold),
    };
}
export async function loadActiveRules(pool) {
    const result = await pool.query(`SELECT id, user_id, symbol, direction, threshold
     FROM rules
     WHERE status = 'active'`);
    return result.rows.map(shapeRule);
}
export async function loadActiveRule(pool, ruleId) {
    const result = await pool.query(`SELECT id, user_id, symbol, direction, threshold
     FROM rules
     WHERE id = $1 AND status = 'active'`, [ruleId]);
    const row = result.rows[0];
    return row ? shapeRule(row) : null;
}
