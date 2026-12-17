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

  it('retries failed batches with exponential backoff', async () => {
    vi.useFakeTimers()
    const error = new Error('insert failed')
    const flush = vi
      .fn<(items: number[]) => Promise<void>>()
      .mockRejectedValueOnce(error)
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(undefined)
    const onError = vi.fn()
    const buffer = new BatchBuffer(flush, 1000, 500, onError)

    await buffer.add(1)
    await vi.advanceTimersByTimeAsync(500)

    expect(onError).toHaveBeenCalledWith(error)
    expect(flush).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(500)
    expect(flush).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(999)
    expect(flush).toHaveBeenCalledTimes(2)

    await vi.advanceTimersByTimeAsync(1)
    expect(flush).toHaveBeenNthCalledWith(3, [1])

    await buffer.close()
  })

  it('waits for retry success before adding another full batch', async () => {
    vi.useFakeTimers()
    const error = new Error('insert failed')
    const flush = vi
      .fn<(items: number[]) => Promise<void>>()
      .mockRejectedValueOnce(error)
      .mockResolvedValue(undefined)
    const buffer = new BatchBuffer(flush, 2, 500, vi.fn())

    await buffer.add(1)
    const secondAdd = buffer.add(2)
    await vi.advanceTimersByTimeAsync(0)
    expect(flush).toHaveBeenCalledWith([1, 2])

    await vi.advanceTimersByTimeAsync(500)
    await secondAdd
    expect(flush).toHaveBeenCalledTimes(2)
    expect(flush).toHaveBeenLastCalledWith([1, 2])

    await buffer.close()
  })
})
