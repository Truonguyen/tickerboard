export interface KafkaOffset {
  topic: string
  partition: number
  offset: string
}

export interface CommitOffset {
  topic: string
  partition: number
  offset: string
}

export function highestOffsets(
  offsets: KafkaOffset[],
): CommitOffset[] {
  const highest = new Map<string, CommitOffset>()

  for (const item of offsets) {
    const key = `${item.topic}:${item.partition}`
    const nextOffset = String(BigInt(item.offset) + 1n)
    const current = highest.get(key)

    if (
      current === undefined ||
      BigInt(nextOffset) > BigInt(current.offset)
    ) {
      highest.set(key, {
        topic: item.topic,
        partition: item.partition,
        offset: nextOffset,
      })
    }
  }

  return Array.from(highest.values())
}
