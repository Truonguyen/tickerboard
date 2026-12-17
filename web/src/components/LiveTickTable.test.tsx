import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LiveTickTable } from './LiveTickTable'

describe('LiveTickTable', () => {
  it('renders the latest price for a live symbol', () => {
    render(
      <LiveTickTable
        ticks={[{ symbol: 'AAPL', price: 198.73, ts: 123 }]}
        status="live"
        error={null}
      />,
    )

    expect(
      screen.getByRole('table', {
        name: 'Latest tick received for each symbol',
      }),
    ).toBeVisible()
    expect(screen.getByRole('cell', { name: '$198.73' })).toBeVisible()
  })

  it('shows a visible disconnected indicator', () => {
    const { getByRole } = render(
      <LiveTickTable ticks={[]} status="offline" error={null} />,
    )

    expect(getByRole('status')).toHaveTextContent('Disconnected')
  })
})
