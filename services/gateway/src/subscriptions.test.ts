import { describe, expect, it } from 'vitest'
import { parseSubscribeMessage } from './subscriptions.js'

describe('parseSubscribeMessage', () => {
  it('normalizes and deduplicates symbol lists', () => {
    expect(
      parseSubscribeMessage(
        JSON.stringify({
          type: 'subscribe',
          symbols: [' aapl ', 'MSFT', 'AAPL'],
        }),
      ),
    ).toEqual(['AAPL', 'MSFT'])
  })

  it('rejects invalid subscription messages', () => {
    expect(parseSubscribeMessage('not json')).toBeNull()
    expect(
      parseSubscribeMessage(
        JSON.stringify({ type: 'subscribe', symbols: ['AAPL', 3] }),
      ),
    ).toBeNull()
  })
})
