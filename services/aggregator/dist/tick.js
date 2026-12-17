export function parseTick(value) {
    if (!value) {
        throw new Error('Tick message has no value');
    }
    let parsed;
    try {
        parsed = JSON.parse(value.toString('utf8'));
    }
    catch (error) {
        throw new Error('Tick message is not valid JSON', { cause: error });
    }
    if (typeof parsed !== 'object' ||
        parsed === null ||
        !('symbol' in parsed) ||
        typeof parsed.symbol !== 'string' ||
        parsed.symbol.length === 0 ||
        !('price' in parsed) ||
        typeof parsed.price !== 'number' ||
        !Number.isFinite(parsed.price) ||
        !('ts' in parsed) ||
        typeof parsed.ts !== 'number' ||
        !Number.isFinite(parsed.ts)) {
        throw new Error('Tick message has an invalid shape');
    }
    return {
        symbol: parsed.symbol,
        price: parsed.price,
        ts: parsed.ts,
    };
}
