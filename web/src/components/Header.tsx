export function Header() {
  return (
    <header className="topbar">
      <a className="brand" href="#overview" aria-label="TickerBoard home">
        <span className="brand__mark" aria-hidden="true">
          TB
        </span>
        <span>TickerBoard</span>
      </a>

      <nav className="topbar__nav" aria-label="Primary navigation">
        <a className="topbar__link topbar__link--active" href="#overview">
          Overview
        </a>
        <a className="topbar__link" href="#watchlist">
          Watchlist
        </a>
        <a className="topbar__link" href="#activity">
          Activity
        </a>
      </nav>

      <div className="topbar__actions">
        <span className="market-status">
          <span className="market-status__dot" aria-hidden="true" />
          Market open
        </span>
        <button className="avatar" type="button" aria-label="Open profile menu">
          JD
        </button>
      </div>
    </header>
  )
}
