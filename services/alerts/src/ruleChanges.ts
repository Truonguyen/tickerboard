export interface RuleChange {
  type: 'created' | 'deleted'
  ruleId: string
  userId: string
  symbol: string
}

export function parseRuleChange(value: Buffer | null): RuleChange {
  if (!value) {
    throw new Error('Rule-change message has no value')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(value.toString('utf8')) as unknown
  } catch (error) {
    throw new Error('Rule-change message is not valid JSON', {
      cause: error,
    })
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('type' in parsed) ||
    (parsed.type !== 'created' && parsed.type !== 'deleted') ||
    !('ruleId' in parsed) ||
    typeof parsed.ruleId !== 'string' ||
    !('userId' in parsed) ||
    typeof parsed.userId !== 'string' ||
    !('symbol' in parsed) ||
    typeof parsed.symbol !== 'string'
  ) {
    throw new Error('Rule-change message has an invalid shape')
  }

  return {
    type: parsed.type,
    ruleId: parsed.ruleId,
    userId: parsed.userId,
    symbol: parsed.symbol,
  }
}
