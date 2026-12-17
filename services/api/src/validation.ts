import { z } from 'zod'

export const candleIntervalSchema = z.enum(['1m', '5m', '1h'])

export const historyQuerySchema = z.object({
  symbol: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[a-zA-Z0-9.^_-]+$/)
    .transform((symbol) => symbol.toUpperCase()),
  interval: candleIntervalSchema,
  limit: z.coerce.number().int().min(1).max(1000).default(200),
})

export type CandleInterval = z.infer<typeof candleIntervalSchema>
export type HistoryQuery = z.infer<typeof historyQuerySchema>

export const userIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)

export const ruleIdSchema = z.uuid()

export const createRuleSchema = z.object({
  userId: userIdSchema,
  symbol: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[a-zA-Z0-9.^_-]+$/)
    .transform((symbol) => symbol.toUpperCase()),
  direction: z.enum(['above', 'below']),
  threshold: z.number().finite(),
})

export const listRulesQuerySchema = z.object({
  userId: userIdSchema,
})

export type RuleDirection = z.infer<typeof createRuleSchema>['direction']
export type RuleStatus = 'active' | 'triggered'
export type CreateRuleInput = z.infer<typeof createRuleSchema>
