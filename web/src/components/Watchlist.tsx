import { useMemo, useState } from 'react'
import { watchlistItems } from '../data'
import type { WatchlistItem } from '../types'
import { Sparkline } from './Sparkline'

interface WatchlistProps {
  selectedSymbol: string
  onSelect: (symbol: string) => void
}

function WatchlistRow({
  item,
  isSelected,
  onSelect,
}: {
  item: WatchlistItem
  isSelected: boolean
  onSelect: (symbol: string) => void
}) {
  return (
    <button
      className={`watchlist-row${isSelected ? ' watchlist-row--selected' : ''}`}
      type="button"
      onClick={() => onSelect(item.symbol)}
      aria-pressed={isSelected}
    >
      <span className="watchlist-row__company">
        <span className="ticker-icon">{item.symbol.slice(0, 2)}</span>
        <span>
          <strong>{item.symbol}</strong>
          <small>{item.company}</small>
        </span>
      </span>
      <span className="watchlist-row__price">
        <strong>{item.price}</strong>
        <small className={`change-text--${item.direction}`}>
          {item.changePercent}
        </small>
      </span>
      <span className="watchlist-row__chart">
        <Sparkline values={item.sparkline} direction={item.direction} />
      </span>
      <span className="watchlist-row__volume">
        <strong>{item.volume}</strong>
        <small>Volume</small>
      </span>
      <span className="watchlist-row__cap">
        <strong>{item.marketCap}</strong>
        <small>Market cap</small>
      </span>
    </button>
  )
}

export function Watchlist({ selectedSymbol, onSelect }: WatchlistProps) {
  const [searchTerm, setSearchTerm] = useState('')

  const filteredItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return watchlistItems

    return watchlistItems.filter(
      (item) =>
        item.symbol.toLowerCase().includes(term) ||
        item.company.toLowerCase().includes(term),
    )
  }, [searchTerm])

  return (
    <section
      id="watchlist"
      className="panel watchlist"
      aria-labelledby="watchlist-heading"
    >
      <div className="panel__header">
        <div>
          <p className="eyebrow">Your portfolio</p>
          <h2 id="watchlist-heading">Watchlist</h2>
        </div>
        <label className="search">
          <span className="sr-only">Search watchlist</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m16.5 16.5 4 4" />
          </svg>
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search symbols"
          />
        </label>
      </div>

      <div className="watchlist__labels" aria-hidden="true">
        <span>Company</span>
        <span>Price</span>
        <span>Trend</span>
        <span>Volume</span>
        <span>Market cap</span>
      </div>

      <div className="watchlist__rows">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => (
            <WatchlistRow
              key={item.symbol}
              item={item}
              isSelected={selectedSymbol === item.symbol}
              onSelect={onSelect}
            />
          ))
        ) : (
          <p className="empty-state">No symbols match "{searchTerm}".</p>
        )}
      </div>
    </section>
  )
}
