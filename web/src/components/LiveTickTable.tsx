import type { ConnectionStatus, Tick } from '../types'

interface LiveTickTableProps {
  ticks: Tick[]
  status: ConnectionStatus
  error: string | null
}

const statusLabels: Record<ConnectionStatus, string> = {
  connecting: 'Connecting',
  live: 'Live',
  reconnecting: 'Disconnected · reconnecting',
  offline: 'Disconnected',
}

function formatTickTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function LiveTickTable({
  ticks,
  status,
  error,
}: LiveTickTableProps) {
  return (
    <section
      className="panel live-table"
      aria-labelledby="live-ticks-heading"
    >
      <div className="panel__header">
        <div>
          <p className="eyebrow">WebSocket stream</p>
          <h2 id="live-ticks-heading">Live ticks</h2>
        </div>
        <span
          className={`connection-status connection-status--${status}`}
          role="status"
          aria-live="polite"
        >
          <span aria-hidden="true" />
          {statusLabels[status]}
        </span>
      </div>

      {error && <p className="stream-error">{error}</p>}

      <div className="table-scroll">
        <table>
          <caption className="sr-only">
            Latest tick received for each symbol
          </caption>
          <thead>
            <tr>
              <th scope="col">Symbol</th>
              <th scope="col">Price</th>
              <th scope="col">Updated</th>
            </tr>
          </thead>
          <tbody>
            {ticks.map((tick) => (
              <tr key={tick.symbol}>
                <th scope="row">{tick.symbol}</th>
                <td>${tick.price.toFixed(2)}</td>
                <td>
                  <time dateTime={new Date(tick.ts).toISOString()}>
                    {formatTickTime(tick.ts)}
                  </time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {ticks.length === 0 && status === 'live' && (
        <p className="empty-state">Waiting for the first tick...</p>
      )}
    </section>
  )
}
