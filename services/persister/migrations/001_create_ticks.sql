CREATE TABLE IF NOT EXISTS ticks (
  symbol TEXT NOT NULL,
  price DOUBLE PRECISION NOT NULL,
  ts BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ticks_symbol_ts_desc
  ON ticks (symbol, ts DESC);
