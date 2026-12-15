import { afterEach, describe, expect, it, vi } from 'vitest'
import { BatchBuffer } from './batcher.js'

describe('BatchBuffer', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('flushes when the maximum message count is reached', async () => {
    const flush = vi.fn(async (_items: number[]) => undefined)
    const buffer = new BatchBuffer(flush, 3, 500, vi.fn())

    await buffer.add(1)
    await buffer.add(2)
    expect(flush).not.toHaveBeenCalled()

    await buffer.add(3)
    expect(flush).toHaveBeenCalledWith([1, 2, 3])

    await buffer.close()
  })

  it('flushes after the configured interval', async () => {
    vi.useFakeTimers()
    const flush = vi.fn(async (_items: number[]) => undefined)
    const buffer = new BatchBuffer(flush, 1000, 500, vi.fn())

    await buffer.add(1)
    await vi.advanceTimersByTimeAsync(499)
    expect(flush).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(flush).toHaveBeenCalledWith([1])

    await buffer.close()
  })

  it('requeues messages when a flush fails', async () => {
    vi.useFakeTimers()
    const error = new Error('insert failed')
    const flush = vi
      .fn<(items: number[]) => Promise<void>>()
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(undefined)
    const onError = vi.fn()
    const buffer = new BatchBuffer(flush, 1000, 500, onError)

    await buffer.add(1)
    await vi.advanceTimersByTimeAsync(500)

    expect(onError).toHaveBeenCalledWith(error)

    await vi.advanceTimersByTimeAsync(500)
    expect(flush).toHaveBeenNthCalledWith(2, [1])

    await buffer.close()
  })
})
