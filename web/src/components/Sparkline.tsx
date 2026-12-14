interface SparklineProps {
  values: number[]
  direction: 'up' | 'down'
}

function getPoints(values: number[]): string {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1

  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100
      const y = 34 - ((value - min) / range) * 28
      return `${x},${y}`
    })
    .join(' ')
}

export function Sparkline({ values, direction }: SparklineProps) {
  return (
    <svg
      className={`sparkline sparkline--${direction}`}
      viewBox="0 0 100 40"
      role="img"
      aria-label={`${direction === 'up' ? 'Upward' : 'Downward'} price trend`}
    >
      <polyline points={getPoints(values)} fill="none" />
    </svg>
  )
}
