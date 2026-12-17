import type { AddressInfo } from 'node:net'
import { Pool } from 'pg'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApiApp } from './app.js'

const row = {
  id: '4a71b19d-16a3-4fd8-a31e-cf99220a0d6f',
  user_id: 'user-1',
  symbol: 'AAPL',
  direction: 'above',
  threshold: '190.25',
  status: 'active',
  created_at: '2026-01-01T00:00:00.000Z',
  triggered_at: null,
}

const servers: ReturnType<ReturnType<typeof createApiApp>['listen']>[] = []

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) {
              reject(error)
              return
            }
            resolve()
          })
        }),
    ),
  )
  vi.restoreAllMocks()
})

async function startApp(pool: Pool, publisher: { publish: () => Promise<void> }) {
  const app = createApiApp({
    pool,
    corsOrigin: '*',
    rulePublisher: publisher,
  })
  const server = app.listen(0)
  servers.push(server)
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('Expected a TCP server address')
  }
  return `http://127.0.0.1:${(address as AddressInfo).port}`
}

describe('rule routes', () => {
  it('creates, lists, and deletes rules with Kafka change messages', async () => {
    const pool = new Pool()
    vi.spyOn(pool, 'query')
      .mockResolvedValueOnce({ rows: [row] } as never)
      .mockResolvedValueOnce({ rows: [row] } as never)
      .mockResolvedValueOnce({ rows: [row] } as never)
    const publish = vi.fn(async () => undefined)
    const baseUrl = await startApp(pool, { publish })

    const createResponse = await fetch(`${baseUrl}/rules`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        userId: 'user-1',
        symbol: 'aapl',
        direction: 'above',
        threshold: 190.25,
      }),
    })
    expect(createResponse.status).toBe(201)
    expect(await createResponse.json()).toMatchObject({
      id: row.id,
      userId: 'user-1',
      symbol: 'AAPL',
      threshold: 190.25,
    })

    const listResponse = await fetch(
      `${baseUrl}/rules?userId=user-1`,
    )
    expect(listResponse.status).toBe(200)
    expect(await listResponse.json()).toEqual({
      rules: [
        expect.objectContaining({
          id: row.id,
          userId: 'user-1',
          symbol: 'AAPL',
        }),
      ],
    })

    const deleteResponse = await fetch(`${baseUrl}/rules/${row.id}`, {
      method: 'DELETE',
    })
    expect(deleteResponse.status).toBe(200)
    expect(await deleteResponse.json()).toMatchObject({
      id: row.id,
      userId: 'user-1',
    })

    expect(publish).toHaveBeenCalledTimes(2)
    expect(publish).toHaveBeenNthCalledWith(1, {
      type: 'created',
      ruleId: row.id,
      userId: 'user-1',
      symbol: 'AAPL',
    })
    expect(publish).toHaveBeenNthCalledWith(2, {
      type: 'deleted',
      ruleId: row.id,
      userId: 'user-1',
      symbol: 'AAPL',
    })
  })

  it('returns 400 for invalid rule input', async () => {
    const pool = new Pool()
    const query = vi.spyOn(pool, 'query')
    const publish = vi.fn(async () => undefined)
    const baseUrl = await startApp(pool, { publish })

    const response = await fetch(`${baseUrl}/rules`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        userId: 'user-1',
        symbol: 'AAPL',
        direction: 'other',
        threshold: 190.25,
      }),
    })

    expect(response.status).toBe(400)
    expect(query).not.toHaveBeenCalled()
    expect(publish).not.toHaveBeenCalled()
  })
})
