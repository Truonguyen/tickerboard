import type { Consumer } from 'kafkajs'

export async function drainConsumer(
  consumer: Pick<Consumer, 'pause' | 'stop'>,
  topic: string,
  waitForMessages: () => Promise<void>,
  closeBatcher: () => Promise<void>,
): Promise<void> {
  consumer.pause([{ topic }])
  await waitForMessages()
  await closeBatcher()
  await consumer.stop()
}
