const INITIAL_RETRY_DELAY_MS = 500
const MAX_RETRY_DELAY_MS = 30000

export class BatchBuffer<T> {
  private pending: T[] = []
  private timer: ReturnType<typeof setTimeout> | undefined
  private flushInProgress: Promise<void> | undefined
  private closed = false

  constructor(
    private readonly flush: (items: T[]) => Promise<void>,
    private readonly maxMessages: number,
    private readonly intervalMs: number,
    private readonly onError: (error: unknown) => void,
  ) {}

  async add(item: T): Promise<void> {
    if (this.closed) {
      throw new Error('Cannot add messages after the batch buffer is closed')
    }

    this.pending.push(item)

    if (this.pending.length === 1) {
      this.scheduleTimer()
    }

    if (this.pending.length >= this.maxMessages) {
      await this.flushPending()
    }
  }

  async close(): Promise<void> {
    this.closed = true
    this.clearTimer()

    while (this.pending.length > 0 || this.flushInProgress) {
      await this.flushPending()
    }
  }

  private scheduleTimer(): void {
    this.clearTimer()
    this.timer = setTimeout(() => {
      this.timer = undefined
      void this.flushPending().catch(this.onError)
    }, this.intervalMs)
  }

  private clearTimer(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
  }

  private async flushPending(): Promise<void> {
    if (this.flushInProgress) {
      await this.flushInProgress
      if (this.pending.length > 0) {
        await this.flushPending()
      }
      return
    }

    if (this.pending.length === 0) {
      return
    }

    const items = this.pending.splice(0)
    this.clearTimer()

    const operation = this.flushWithRetry(items)
    this.flushInProgress = operation

    try {
      await operation
    } finally {
      this.flushInProgress = undefined
    }

    if (this.pending.length >= this.maxMessages) {
      await this.flushPending()
    } else if (this.pending.length > 0 && this.timer === undefined) {
      this.scheduleTimer()
    }
  }

  private async flushWithRetry(items: T[]): Promise<void> {
    let attempt = 0

    while (true) {
      try {
        await this.flush(items)
        return
      } catch (error) {
        this.onError(error)
        const delay = Math.min(
          INITIAL_RETRY_DELAY_MS * 2 ** attempt,
          MAX_RETRY_DELAY_MS,
        )
        attempt += 1
        await new Promise<void>((resolve) => setTimeout(resolve, delay))
      }
    }
  }
}
