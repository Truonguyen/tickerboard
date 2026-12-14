import '@testing-library/jest-dom/vitest'
import { beforeEach, vi } from 'vitest'

export class MockWebSocket {
  static instances: MockWebSocket[] = []

  readonly url: string
  readyState = 0
  onopen: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  onerror: (() => void) | null = null
  onclose: (() => void) | null = null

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

  close(): void {
    this.readyState = 3
    this.onclose?.()
  }
}

vi.stubGlobal('WebSocket', MockWebSocket)

beforeEach(() => {
  MockWebSocket.instances = []
})
