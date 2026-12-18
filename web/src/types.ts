export type Direction = 'up' | 'down'

export interface MarketIndex {
  symbol: string
  name: string
  value: string
  change: string
  changePercent: string
  direction: Direction
  sparkline: number[]
}

export interface WatchlistItem {
  symbol: string
  company: string
  price: string
  change: string
  changePercent: string
  direction: Direction
  volume: string
  marketCap: string
  sparkline: number[]
}

export interface ActivityItem {
  id: number | string
  symbol: string
  type: 'price' | 'alert'
  title: string
  detail: string
  time: string
}

export interface Tick {
  symbol: string
  price: number
  ts: number
}

export interface TickEvent {
  sequence: number
  tick: Tick
}

export interface AlertEvent {
  ruleId: string
  userId: string
  symbol: string
  direction: 'above' | 'below'
  threshold: number
  price: number
  ts: number
}

export type ConnectionStatus =
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'offline'
