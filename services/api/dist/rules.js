function shapeRule(row) {
    return {
        id: row.id,
        userId: row.user_id,
        symbol: row.symbol,
        direction: row.direction,
        threshold: Number(row.threshold),
        status: row.status,
        createdAt: new Date(row.created_at).toISOString(),
        triggeredAt: row.triggered_at === null
            ? null
            : new Date(row.triggered_at).toISOString(),
    };
}
export async function createRule(pool, publisher, input) {
    const result = await pool.query(`INSERT INTO rules (user_id, symbol, direction, threshold, status)
     VALUES ($1, $2, $3, $4, 'active')
     RETURNING id, user_id, symbol, direction, threshold, status,
               created_at, triggered_at`, [input.userId, input.symbol, input.direction, input.threshold]);
    const row = result.rows[0];
    if (!row) {
        throw new Error('Rule insert returned no row');
    }
    const rule = shapeRule(row);
    await publisher.publish({
        type: 'created',
        ruleId: rule.id,
        userId: rule.userId,
        symbol: rule.symbol,
    });
    return rule;
}
export async function listRules(pool, userId) {
    const result = await pool.query(`SELECT id, user_id, symbol, direction, threshold, status,
            created_at, triggered_at
     FROM rules
     WHERE user_id = $1
     ORDER BY created_at DESC`, [userId]);
    return result.rows.map(shapeRule);
}
export async function deleteRule(pool, publisher, ruleId) {
    const result = await pool.query(`DELETE FROM rules
     WHERE id = $1
     RETURNING id, user_id, symbol, direction, threshold, status,
               created_at, triggered_at`, [ruleId]);
    const row = result.rows[0];
    if (!row) {
        return null;
    }
    const rule = shapeRule(row);
    await publisher.publish({
        type: 'deleted',
        ruleId: rule.id,
        userId: rule.userId,
        symbol: rule.symbol,
    });
    return rule;
}
