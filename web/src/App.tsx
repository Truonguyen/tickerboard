import { useState } from 'react'
import './App.css'
import { ActivityPanel } from './components/ActivityPanel'
import { Header } from './components/Header'
import { LiveTickTable } from './components/LiveTickTable'
import { MarketOverview } from './components/MarketOverview'
import { SymbolDetail } from './components/SymbolDetail'
import { Watchlist } from './components/Watchlist'
import { watchlistItems } from './data'
import { useTickStream } from './hooks/useTickStream'

const websocketUrl =
  import.meta.env.VITE_WS_URL ?? 'ws://localhost:8080'
const historyUrl =
  import.meta.env.VITE_HISTORY_URL ?? '/history'
const subscribedSymbols = watchlistItems.map((item) => item.symbol)

function App() {
  const [selectedSymbol, setSelectedSymbol] = useState('NVDA')
  const stream = useTickStream(websocketUrl, subscribedSymbols)

  return (
    <div className="app-shell">
      <Header />
      <main>
        <MarketOverview />
        <SymbolDetail
          symbol={selectedSymbol}
          tickEvents={stream.tickEvents}
          historyUrl={historyUrl}
        />
        <LiveTickTable
          ticks={stream.ticks}
          status={stream.status}
          error={stream.error}
        />
        <div className="dashboard-grid">
          <Watchlist
            selectedSymbol={selectedSymbol}
            onSelect={setSelectedSymbol}
          />
          <ActivityPanel alerts={stream.alerts} />
        </div>
      </main>
    </div>
  )
}

export default App
