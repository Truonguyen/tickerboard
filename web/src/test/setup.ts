import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'

const mockChartMocks = vi.hoisted(() => {
  const series = {
    setData: vi.fn(),
    update: vi.fn(),
  }
  const timeScale = {
    fitContent: vi.fn(),
  }
  const chart = {
    addSeries: vi.fn(() => series),
    timeScale: vi.fn(() => timeScale),
    remove: vi.fn(),
  }

  return {
    chart,
    series,
    createChart: vi.fn(() => chart),
  }
})

vi.mock('lightweight-charts', () => ({
  CandlestickSeries: {},
  ColorType: { Solid: 'solid' },
  createChart: mockChartMocks.createChart,
}))

export function getChartMocks() {
  return mockChartMocks
}

export const mockFetch = vi.fn(
  async (input: RequestInfo | URL): Promise<Response> => {
    const url = new URL(
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url,
      'http://localhost',
    )
    return new Response(
      JSON.stringify({
        symbol: url.searchParams.get('symbol'),
        interval: url.searchParams.get('interval'),
        candles: [],
      }),
      { status: 200 },
    )
  },
)

vi.stubGlobal('fetch', mockFetch)

export class MockWebSocket {
  static instances: MockWebSocket[] = []

  readonly url: string
  readyState = 0
  onopen: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  onerror: (() => void) | null = null
  onclose: (() => void) | null = null
  sentMessages: string[] = []

  constructor(url: string) {
    this.url = url
    MockWebSocket.instances.push(this)
  }

  open(): void {
    this.readyState = 1
    this.onopen?.()
  }

  message(data: string): void {
    this.onmessage?.({ data })
  }

  send(data: string): void {
    this.sentMessages.push(data)
  }

  close(): void {
    this.readyState = 3
    this.onclose?.()
  }
}

vi.stubGlobal('WebSocket', MockWebSocket)

afterEach(() => {
  cleanup()
})

beforeEach(() => {
  MockWebSocket.instances = []
  mockFetch.mockClear()
  mockChartMocks.createChart.mockClear()
  mockChartMocks.chart.addSeries.mockClear()
  mockChartMocks.chart.timeScale.mockClear()
  mockChartMocks.chart.remove.mockClear()
  mockChartMocks.series.setData.mockClear()
  mockChartMocks.series.update.mockClear()
})
