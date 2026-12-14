import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('TickerBoard dashboard', () => {
  it('filters the watchlist by symbol or company', async () => {
    const user = userEvent.setup()
    render(<App />)

    const watchlist = screen.getByRole('region', { name: 'Watchlist' })
    const search = within(watchlist).getByRole('searchbox', {
      name: 'Search watchlist',
    })

    await user.type(search, 'apple')

    expect(
      within(watchlist).getByRole('button', {
        name: /AAPL Apple Inc/,
      }),
    ).toBeVisible()
    expect(
      within(watchlist).queryByRole('button', {
        name: /NVDA NVIDIA Corp/,
      }),
    ).not.toBeInTheDocument()
  })
})
