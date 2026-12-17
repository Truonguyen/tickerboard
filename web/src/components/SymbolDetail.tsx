import {
  CandlestickSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
} from 'lightweight-charts'
import { useEffect, useRef, useState } from 'react'
import type { TickEvent } from '../types'
import {
  applyTickToCandle,
  parseHistoryResponse,
  toChartCandle,
  type CandleInterval,
  type ChartCandle,
} from '../candles'
import { watchlistItems } from '../data'

interface SymbolDetailProps {
  symbol: string
  tickEvents: TickEvent[]
  historyUrl: string
}

type HistoryStatus = 'loading' | 'ready' | 'error'

export function SymbolDetail({
  symbol,
  tickEvents,
  historyUrl,
}: SymbolDetailProps) {
  const [interval, setInterval] = useState<CandleInterval>('1m')
  const [historyStatus, setHistoryStatus] =
    useState<HistoryStatus>('loading')
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [hasCandles, setHasCandles] = useState(false)
  const [retry, setRetry] = useState(0)
  const [loadedKey, setLoadedKey] = useState('')
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const lastCandleRef = useRef<ChartCandle | null>(null)
  const lastProcessedSequenceRef = useRef(0)
  const requestKey = `${symbol}:${interval}`
  const company = watchlistItems.find((item) => item.symbol === symbol)?.company

  useEffect(() => {
    const container = chartContainerRef.current
    if (!container) return

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#52645b',
      },
      grid: {
        vertLines: { color: '#edf1ef' },
        horzLines: { color: '#edf1ef' },
      },
      rightPriceScale: { borderColor: '#dde6e1' },
      timeScale: {
        borderColor: '#dde6e1',
        timeVisible: true,
        secondsVisible: false,
      },
    })
    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#20ad72',
      downColor: '#d4584d',
      borderVisible: false,
      wickUpColor: '#20ad72',
      wickDownColor: '#d4584d',
    })
    chartRef.current = chart
    seriesRef.current = series

    return () => {
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const series = seriesRef.current
    setHistoryStatus('loading')
    setHistoryError(null)
    setHasCandles(false)
    setLoadedKey('')
    lastCandleRef.current = null
    lastProcessedSequenceRef.current = 0
    series?.setData([])

    const url = new URL(historyUrl, window.location.origin)
    url.searchParams.set('symbol', symbol)
    url.searchParams.set('interval', interval)
    url.searchParams.set('limit', '200')

    void fetch(url, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`History request failed (${response.status})`)
        }
        return (await response.json()) as unknown
      })
      .then((payload: unknown) => {
        const candles = parseHistoryResponse(payload, symbol, interval).map(
          (candle) => toChartCandle(candle, interval),
        )
        if (controller.signal.aborted) return

        seriesRef.current?.setData(candles)
        chartRef.current?.timeScale().fitContent()
        lastCandleRef.current =
          candles.length > 0 ? candles[candles.length - 1] ?? null : null
        setHasCandles(candles.length > 0)
        setLoadedKey(requestKey)
        setHistoryStatus('ready')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setHistoryError(
          error instanceof Error ? error.message : 'Unable to load history',
        )
        setHistoryStatus('error')
      })

    return () => controller.abort()
  }, [historyUrl, interval, requestKey, retry, symbol])

  useEffect(() => {
    if (historyStatus !== 'ready' || loadedKey !== requestKey) return

    for (const event of tickEvents) {
      if (event.sequence <= lastProcessedSequenceRef.current) continue
      lastProcessedSequenceRef.current = event.sequence

      if (event.tick.symbol !== symbol) continue

      const candle = applyTickToCandle(
        lastCandleRef.current,
        event.tick,
        interval,
      )
      if (candle && candle !== lastCandleRef.current) {
        seriesRef.current?.update(candle)
        lastCandleRef.current = candle
        setHasCandles(true)
      }
    }
  }, [historyStatus, interval, loadedKey, requestKey, symbol, tickEvents])

  return (
    <section
      className="panel symbol-detail"
      aria-labelledby="symbol-detail-heading"
    >
      <div className="panel__header">
        <div>
          <p className="eyebrow">Selected symbol</p>
          <h2 id="symbol-detail-heading">
            {symbol}
            {company && <span className="symbol-detail__company">{company}</span>}
          </h2>
        </div>
        <div
          className="interval-picker"
          role="group"
          aria-label="Candle interval"
        >
          {(['1m', '5m'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={interval === value}
              onClick={() => setInterval(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className="symbol-detail__chart-wrap">
        <div
          ref={chartContainerRef}
          className="symbol-detail__chart"
          role="img"
          aria-label={`${symbol} ${interval} candlestick chart`}
        />
        {historyStatus === 'loading' && (
          <p className="chart-message" role="status">
            Loading {symbol} history...
          </p>
        )}
        {historyStatus === 'error' && (
          <div className="chart-message chart-message--error" role="alert">
            <span>{historyError}</span>
            <button type="button" onClick={() => setRetry((value) => value + 1)}>
              Retry
            </button>
          </div>
        )}
        {historyStatus === 'ready' && !hasCandles && (
          <p className="chart-message" role="status">
            Waiting for {symbol} ticks…
          </p>
        )}
      </div>

      <a
        className="chart-attribution"
        href="https://www.tradingview.com/"
        target="_blank"
        rel="noreferrer"
      >
        Charts by TradingView
      </a>
    </section>
  )
}
