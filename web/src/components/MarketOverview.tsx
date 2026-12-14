import { marketIndexes } from '../data'
import { Sparkline } from './Sparkline'

export function MarketOverview() {
  return (
    <section id="overview" className="section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">US markets</p>
          <h1>Good afternoon, Jordan</h1>
        </div>
        <span className="last-updated">Updated just now</span>
      </div>

      <div className="market-grid">
        {marketIndexes.map((index) => (
          <article className="market-card" key={index.symbol}>
            <div className="market-card__heading">
              <div>
                <span className="market-card__symbol">{index.symbol}</span>
                <span className="market-card__name">{index.name}</span>
              </div>
              <span
                className={`change-badge change-badge--${index.direction}`}
              >
                {index.changePercent}
              </span>
            </div>
            <div className="market-card__data">
              <div>
                <strong>{index.value}</strong>
                <span
                  className={`change-text change-text--${index.direction}`}
                >
                  {index.change}
                </span>
              </div>
              <Sparkline
                values={index.sparkline}
                direction={index.direction}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
