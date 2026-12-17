import type { Rule } from './rules.js'
import type { Tick } from './tick.js'

export function findMatchingRules(rules: Rule[], tick: Tick): Rule[] {
  return rules.filter((rule) =>
    rule.direction === 'above'
      ? tick.price > rule.threshold
      : tick.price < rule.threshold,
  )
}
