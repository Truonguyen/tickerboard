export class RuleMap {
    rulesBySymbol = new Map();
    load(rules) {
        this.rulesBySymbol.clear();
        for (const rule of rules) {
            this.add(rule);
        }
    }
    add(rule) {
        let rules = this.rulesBySymbol.get(rule.symbol);
        if (!rules) {
            rules = new Map();
            this.rulesBySymbol.set(rule.symbol, rules);
        }
        rules.set(rule.id, rule);
    }
    delete(ruleId) {
        for (const [symbol, rules] of this.rulesBySymbol) {
            if (rules.delete(ruleId) && rules.size === 0) {
                this.rulesBySymbol.delete(symbol);
            }
        }
    }
    get(symbol) {
        return Array.from(this.rulesBySymbol.get(symbol)?.values() ?? []);
    }
}
