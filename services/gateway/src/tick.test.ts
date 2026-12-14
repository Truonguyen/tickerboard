import { describe, expect, it } from 'vitest'
import { parseTick } from './tick.js'

describe('parseTick', () => {
  it('parses a valid tick', () => {
    const value = Buffer.from(
      JSON.stringify({ symbol: 'NVDA', price: 902.1, ts: 123 }),
    )

    expect(parseTick(value)).toEqual({
      symbol: 'NVDA',
      price: 902.1,
      ts: 123,
    })
  })

  it('rejects malformed tick values', () => {
    expect(() => parseTick(Buffer.from('{"symbol":"AAPL"}'))).toThrow(
      'Tick message has an invalid shape',
    )
  })
})
