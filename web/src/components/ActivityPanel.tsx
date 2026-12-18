import { activityItems } from '../data'
import type { ActivityItem, AlertEvent } from '../types'

interface ActivityPanelProps {
  alerts: AlertEvent[]
}

function alertActivity(alert: AlertEvent): ActivityItem {
  return {
    id: `alert-${alert.ruleId}-${alert.ts}`,
    symbol: alert.symbol,
    type: 'alert',
    title: `${alert.symbol} crossed ${alert.direction}`,
    detail: `Price ${alert.price} crossed your ${alert.threshold} target`,
    time: new Date(alert.ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
  }
}

export function ActivityPanel({ alerts }: ActivityPanelProps) {
  const alertActivities = alerts.map(alertActivity)

  return (
    <aside id="activity" className="panel activity-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Live feed</p>
          <h2>Activity</h2>
        </div>
        <span className="live-pill">
          <span aria-hidden="true" />
          Live
        </span>
      </div>

      <div className="activity-list">
        {[...alertActivities, ...activityItems].map((item) => (
          <article className="activity-item" key={item.id}>
            <span className={`activity-item__icon activity-item__icon--${item.type}`}>
              {item.type === 'alert' ? '!' : '\u2197'}
            </span>
            <div>
              <div className="activity-item__heading">
                <strong>{item.title}</strong>
                <time>{item.time}</time>
              </div>
              <p>{item.detail}</p>
              <span className="activity-item__symbol">{item.symbol}</span>
            </div>
          </article>
        ))}
      </div>

      <button className="text-button" type="button">
        View all activity
        <span aria-hidden="true">&rarr;</span>
      </button>
    </aside>
  )
}
