import { useState } from 'react'
import './App.css'
import { ActivityPanel } from './components/ActivityPanel'
import { Header } from './components/Header'
import { LiveTickTable } from './components/LiveTickTable'
import { MarketOverview } from './components/MarketOverview'
import { Watchlist } from './components/Watchlist'
import { useTickStream } from './hooks/useTickStream'

const websocketUrl =
  import.meta.env.VITE_WS_URL ?? 'ws://localhost:8080'

function App() {
  const [selectedSymbol, setSelectedSymbol] = useState('NVDA')
  const stream = useTickStream(websocketUrl)

  return (
    <div className="app-shell">
      <Header />
      <main>
        <MarketOverview />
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
          <ActivityPanel />
        </div>
      </main>
    </div>
  )
}

export default App
