import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ActivityPanel } from './ActivityPanel'

describe('ActivityPanel', () => {
  it('renders live alert events before mock activity', () => {
    render(
      <ActivityPanel
        alerts={[
          {
            ruleId: 'rule-1',
            userId: 'user-1',
            symbol: 'AAPL',
            direction: 'above',
            threshold: 190,
            price: 195,
            ts: 123,
          },
        ]}
      />,
    )

    expect(screen.getByText('AAPL crossed above')).toBeVisible()
    expect(screen.getByText('Price 195 crossed your 190 target')).toBeVisible()
  })
})
