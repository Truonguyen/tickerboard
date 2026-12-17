export type RuleDirection = 'above' | 'below'

export interface Rule {
  id: string
  userId: string
  symbol: string
  direction: RuleDirection
  threshold: number
}

export class RuleMap {
  private readonly rulesBySymbol = new Map<string, Map<string, Rule>>()

  load(rules: Rule[]): void {
    this.rulesBySymbol.clear()
    for (const rule of rules) {
      this.add(rule)
    }
  }

  add(rule: Rule): void {
    let rules = this.rulesBySymbol.get(rule.symbol)
    if (!rules) {
      rules = new Map()
      this.rulesBySymbol.set(rule.symbol, rules)
    }
    rules.set(rule.id, rule)
  }

  delete(ruleId: string): void {
    for (const [symbol, rules] of this.rulesBySymbol) {
      if (rules.delete(ruleId) && rules.size === 0) {
        this.rulesBySymbol.delete(symbol)
      }
    }
  }

  get(symbol: string): Rule[] {
    return Array.from(this.rulesBySymbol.get(symbol)?.values() ?? [])
  }
}
