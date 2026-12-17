const intervalSeconds = {
    '1m': 60,
    '5m': 300,
};
export function bucketStart(ts, interval) {
    const seconds = intervalSeconds[interval];
    return Math.floor(ts / (seconds * 1000)) * seconds * 1000;
}
export function updateCandle(previous, tick, interval) {
    const bucket = bucketStart(tick.ts, interval);
    if (previous === null || previous.bucket !== bucket) {
        return {
            open: tick.price,
            high: tick.price,
            low: tick.price,
            close: tick.price,
            ticks: 1,
            bucket,
        };
    }
    return {
        ...previous,
        high: Math.max(previous.high, tick.price),
        low: Math.min(previous.low, tick.price),
        close: tick.price,
        ticks: previous.ticks + 1,
    };
}
