import cors from 'cors';
import express from 'express';
import { queryHistory } from './history.js';
import { createRule, deleteRule, listRules } from './rules.js';
import { createRuleSchema, historyQuerySchema, listRulesQuerySchema, ruleIdSchema, } from './validation.js';
export function createApiApp({ pool, corsOrigin, rulePublisher, }) {
    const app = express();
    app.use(cors({ origin: corsOrigin }));
    app.use(express.json());
    app.get('/health', async (_request, response) => {
        try {
            await pool.query('SELECT 1');
            response.status(200).json({ status: 'ok' });
        }
        catch (error) {
            console.error('API health check failed', error);
            response.status(503).json({ status: 'unavailable' });
        }
    });
    app.get('/history', async (request, response) => {
        const parsed = historyQuerySchema.safeParse(request.query);
        if (!parsed.success) {
            response.status(400).json({
                error: 'invalid query',
                details: parsed.error.flatten().fieldErrors,
            });
            return;
        }
        try {
            const history = await queryHistory(pool, parsed.data);
            response.status(200).json(history);
        }
        catch (error) {
            console.error('Failed to query tick history', error);
            response.status(500).json({ error: 'failed to query tick history' });
        }
    });
    app.post('/rules', async (request, response) => {
        const parsed = createRuleSchema.safeParse(request.body);
        if (!parsed.success) {
            response.status(400).json({
                error: 'invalid rule',
                details: parsed.error.flatten().fieldErrors,
            });
            return;
        }
        try {
            const rule = await createRule(pool, rulePublisher, parsed.data);
            response.status(201).json(rule);
        }
        catch (error) {
            console.error('Failed to create rule', error);
            response.status(500).json({ error: 'failed to create rule' });
        }
    });
    app.get('/rules', async (request, response) => {
        const parsed = listRulesQuerySchema.safeParse(request.query);
        if (!parsed.success) {
            response.status(400).json({
                error: 'invalid query',
                details: parsed.error.flatten().fieldErrors,
            });
            return;
        }
        try {
            const rules = await listRules(pool, parsed.data.userId);
            response.status(200).json({ rules });
        }
        catch (error) {
            console.error('Failed to list rules', error);
            response.status(500).json({ error: 'failed to list rules' });
        }
    });
    app.delete('/rules/:id', async (request, response) => {
        const parsed = ruleIdSchema.safeParse(request.params.id);
        if (!parsed.success) {
            response.status(400).json({ error: 'invalid rule id' });
            return;
        }
        try {
            const rule = await deleteRule(pool, rulePublisher, parsed.data);
            if (!rule) {
                response.status(404).json({ error: 'rule not found' });
                return;
            }
            response.status(200).json(rule);
        }
        catch (error) {
            console.error('Failed to delete rule', error);
            response.status(500).json({ error: 'failed to delete rule' });
        }
    });
    return app;
}
