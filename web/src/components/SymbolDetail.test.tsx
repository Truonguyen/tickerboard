import { act, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { getChartMocks, mockFetch } from '../test/setup'
import type { TickEvent } from '../types'
import { SymbolDetail } from './SymbolDetail'

const chartMocks = getChartMocks()

describe('SymbolDetail', () => {
  it('loads history before applying buffered live ticks for the selected symbol', async () => {
    let resolveHistory!: (response: Response) => void
    mockFetch.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveHistory = resolve
      }),
    )

    const tickEvents: TickEvent[] = [
      {
        sequence: 1,
        tick: { symbol: 'AAPL', price: 10, ts: 1700000000000 },
      },
      {
        sequence: 2,
        tick: { symbol: 'AAPL', price: 12, ts: 1700000002000 },
      },
      {
        sequence: 3,
        tick: { symbol: 'MSFT', price: 30, ts: 1700000003000 },
      },
    ]

    const { rerender } = render(
      <SymbolDetail symbol="AAPL" tickEvents={[]} historyUrl="/history" />,
    )

    rerender(
      <SymbolDetail
        symbol="AAPL"
        tickEvents={tickEvents}
        historyUrl="/history"
      />,
    )
    expect(chartMocks.series.update).not.toHaveBeenCalled()

    resolveHistory(
      new Response(
        JSON.stringify({
          symbol: 'AAPL',
          interval: '1m',
          candles: [
            {
              ts: 1699999980000,
              open: 9,
              high: 10,
              low: 8,
              close: 9,
            },
          ],
        }),
        { status: 200 },
      ),
    )

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledOnce()
      expect(chartMocks.series.update).toHaveBeenCalledTimes(2)
    })

    expect(String(mockFetch.mock.calls[0]?.[0])).toContain(
      'symbol=AAPL&interval=1m&limit=200',
    )
    expect(
      chartMocks.series.setData.mock.invocationCallOrder[0],
    ).toBeLessThan(chartMocks.series.update.mock.invocationCallOrder[0] ?? 0)
    expect(chartMocks.series.update).toHaveBeenLastCalledWith({
      time: 1699999980,
      open: 9,
      high: 12,
      low: 8,
      close: 12,
    })
    expect(screen.getByRole('heading', { name: /AAPL/ })).toBeVisible()
  })

  it('ignores history that resolves after the selected symbol changes', async () => {
    let resolveAapl!: (response: Response) => void
    let resolveMsft!: (response: Response) => void
    mockFetch
      .mockReturnValueOnce(
        new Promise<Response>((resolve) => {
          resolveAapl = resolve
        }),
      )
      .mockReturnValueOnce(
        new Promise<Response>((resolve) => {
          resolveMsft = resolve
        }),
      )

    const { rerender } = render(
      <SymbolDetail symbol="AAPL" tickEvents={[]} historyUrl="/history" />,
    )
    rerender(
      <SymbolDetail symbol="MSFT" tickEvents={[]} historyUrl="/history" />,
    )

    resolveMsft(
      new Response(
        JSON.stringify({
          symbol: 'MSFT',
          interval: '1m',
          candles: [
            {
              ts: 1700000000000,
              open: 30,
              high: 31,
              low: 29,
              close: 30,
            },
          ],
        }),
        { status: 200 },
      ),
    )

    await waitFor(() => {
      expect(chartMocks.series.setData).toHaveBeenCalledWith([
        {
          time: 1699999980,
          open: 30,
          high: 31,
          low: 29,
          close: 30,
        },
      ])
    })

    await act(async () => {
      resolveAapl(
        new Response(
          JSON.stringify({
            symbol: 'AAPL',
            interval: '1m',
            candles: [
              {
                ts: 1700000000000,
                open: 10,
                high: 11,
                low: 9,
                close: 10,
              },
            ],
          }),
          { status: 200 },
        ),
      )
      await Promise.resolve()
    })

    expect(mockFetch).toHaveBeenCalledTimes(2)
    expect(chartMocks.series.setData).not.toHaveBeenCalledWith([
      {
        time: 1699999980,
        open: 10,
        high: 11,
        low: 9,
        close: 10,
      },
    ])
  })
})
