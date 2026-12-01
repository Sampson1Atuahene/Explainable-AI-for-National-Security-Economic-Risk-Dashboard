CREATE TABLE IF NOT EXISTS demo_exposures (
  id TEXT PRIMARY KEY,
  sector TEXT NOT NULL,
  geography TEXT NOT NULL,
  currency TEXT NOT NULL,
  exposure_usd INTEGER NOT NULL CHECK (exposure_usd >= 0),
  risk_score INTEGER NOT NULL CHECK (risk_score BETWEEN 0 AND 100)
);

CREATE TABLE IF NOT EXISTS demo_audit (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  rules_json TEXT NOT NULL,
  alert_count INTEGER NOT NULL CHECK (alert_count >= 0)
);

CREATE INDEX IF NOT EXISTS demo_audit_created_at_idx ON demo_audit (created_at DESC);

INSERT OR IGNORE INTO demo_exposures
  (id, sector, geography, currency, exposure_usd, risk_score)
VALUES
  ('DEMO-001', 'Commercial real estate', 'United States', 'USD', 420000000, 78),
  ('DEMO-002', 'Business lending', 'United States', 'USD', 310000000, 64),
  ('DEMO-003', 'Energy', 'Canada', 'CAD', 180000000, 72),
  ('DEMO-004', 'Manufacturing', 'Mexico', 'MXN', 95000000, 48),
  ('DEMO-005', 'Consumer finance', 'United States', 'USD', 225000000, 56);
