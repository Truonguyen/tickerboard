export async function triggerRule(pool, publisher, rule, tick) {
    const result = await pool.query(`UPDATE rules
     SET status = 'triggered', triggered_at = now()
     WHERE id = $1 AND status = 'active'`, [rule.id]);
    if (result.rowCount !== 1) {
        return false;
    }
    await publisher.publish({
        ruleId: rule.id,
        userId: rule.userId,
        symbol: rule.symbol,
        direction: rule.direction,
        threshold: rule.threshold,
        price: tick.price,
        ts: tick.ts,
    });
    return true;
}
