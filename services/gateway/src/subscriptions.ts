export function parseSubscribeMessage(data: string): string[] | null {
  let parsed: unknown

  try {
    parsed = JSON.parse(data) as unknown
  } catch {
    return null
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('type' in parsed) ||
    parsed.type !== 'subscribe' ||
    !('symbols' in parsed) ||
    !Array.isArray(parsed.symbols) ||
    !parsed.symbols.every(
      (symbol): symbol is string => typeof symbol === 'string',
    )
  ) {
    return null
  }

  return Array.from(
    new Set(
      parsed.symbols.map((symbol) => symbol.trim().toUpperCase()),
    ),
  )
}
