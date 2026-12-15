export class BatchBuffer<T> {
  private pending: T[] = []
  private timer: ReturnType<typeof setTimeout> | undefined
  private flushChain: Promise<void> = Promise.resolve()

  constructor(
    private readonly flush: (items: T[]) => Promise<void>,
    private readonly maxMessages: number,
    private readonly intervalMs: number,
    private readonly onError: (error: unknown) => void,
  ) {}

  async add(item: T): Promise<void> {
    this.pending.push(item)

    if (this.pending.length === 1) {
      this.scheduleTimer()
    }

    if (this.pending.length >= this.maxMessages) {
      await this.flushPending()
    }
  }

  async close(): Promise<void> {
    this.clearTimer()

    try {
      await this.flushPending()
      await this.flushChain
    } catch (error) {
      this.clearTimer()
      throw error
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
    if (this.pending.length === 0) {
      return
    }

    const items = this.pending.splice(0)
    this.clearTimer()

    const operation = this.flushChain.then(() => this.flush(items))
    this.flushChain = operation.catch(() => undefined)

    try {
      await operation
    } catch (error) {
      this.pending.unshift(...items)
      this.scheduleTimer()
      throw error
    }
  }
}
