import { describe, expect, it, vi } from 'vitest'
import { drainConsumer } from './shutdown.js'

describe('drainConsumer', () => {
  it('pauses intake and flushes before stopping the consumer', async () => {
    const events: string[] = []
    let releaseMessages!: () => void
    const waitForMessages = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          releaseMessages = () => {
            events.push('messages-drained')
            resolve()
          }
        }),
    )
    const consumer = {
      pause: vi.fn(() => events.push('paused')),
      stop: vi.fn(async () => {
        events.push('stopped')
      }),
    }
    const closeBatcher = vi.fn(async () => {
      events.push('flushed')
    })

    const draining = drainConsumer(
      consumer,
      'ticks',
      waitForMessages,
      closeBatcher,
    )

    expect(consumer.pause).toHaveBeenCalledWith([{ topic: 'ticks' }])
    expect(events).toEqual(['paused'])
    expect(closeBatcher).not.toHaveBeenCalled()
    expect(consumer.stop).not.toHaveBeenCalled()

    releaseMessages()
    await draining

    expect(events).toEqual([
      'paused',
      'messages-drained',
      'flushed',
      'stopped',
    ])
  })
})
