export function findMatchingRules(rules, tick) {
    return rules.filter((rule) => rule.direction === 'above'
        ? tick.price > rule.threshold
        : tick.price < rule.threshold);
}
