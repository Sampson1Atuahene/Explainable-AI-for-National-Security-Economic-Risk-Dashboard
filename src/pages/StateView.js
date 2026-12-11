import React, { useMemo, useState } from 'react';
import { DataStatus, fmt, useAtlasData } from '../utils/useAtlasData';

// Tile-grid layout of U.S. states: [column, row].
const GRID = {
  AK: [0, 0], ME: [11, 0], VT: [10, 1], NH: [11, 1], WA: [1, 2], ID: [2, 2], MT: [3, 2], ND: [4, 2], MN: [5, 2],
  IL: [6, 2], WI: [7, 2], MI: [8, 2], NY: [9, 2], RI: [10, 2], MA: [11, 2], OR: [1, 3], NV: [2, 3], WY: [3, 3],
  SD: [4, 3], IA: [5, 3], IN: [6, 3], OH: [7, 3], PA: [8, 3], NJ: [9, 3], CT: [10, 3], CA: [1, 4], UT: [2, 4],
  CO: [3, 4], NE: [4, 4], MO: [5, 4], KY: [6, 4], WV: [7, 4], VA: [8, 4], MD: [9, 4], DE: [10, 4], AZ: [2, 5],
  NM: [3, 5], KS: [4, 5], AR: [5, 5], TN: [6, 5], NC: [7, 5], SC: [8, 5], DC: [9, 5], OK: [4, 6], LA: [5, 6],
  MS: [6, 6], AL: [7, 6], GA: [8, 6], HI: [0, 7], TX: [4, 7], FL: [9, 7],
};
const RAMP = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];

const METRICS = [
  { id: 'high_risk_share', label: 'Banks in national top 10% of model scores', unit: '% of banks', format: (v) => fmt.pct(v, 0) },
  { id: 'unemployment', label: 'Unemployment rate', unit: '%', format: (v) => fmt.pct(v, 1) },
  { id: 'unemployment_change_12m', label: 'Unemployment, 12-month change', unit: 'pp', format: (v) => (v === null || v === undefined ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(1)} pp`) },
  { id: 'failures_since_2008', label: 'Bank failures since 2008', unit: 'banks', format: (v) => (v ?? '—') },
  { id: 'assets_bn', label: 'Bank assets', unit: '$ billions', format: (v) => fmt.bn(v) },
];

function quantileBins(values, n) {
  const sorted = values.filter((v) => v !== null && v !== undefined).sort((a, b) => a - b);
  return Array.from({ length: n - 1 }, (_, i) => sorted[Math.floor(((i + 1) / n) * sorted.length)]);
}

export default function StateView() {
  const state = useAtlasData('states.json');
  const [metricId, setMetricId] = useState('high_risk_share');
  const [selected, setSelected] = useState('');
  const metric = METRICS.find((m) => m.id === metricId);
  const rows = state.data?.states;

  const bins = useMemo(() => (rows ? quantileBins(rows.map((r) => r[metricId]), RAMP.length) : []), [rows, metricId]);
  if (!rows) return <DataStatus state={state} what="state data" />;

  const colorFor = (v) => {
    if (v === null || v === undefined) return '#eef1f5';
    const idx = bins.findIndex((b) => v < b);
    return RAMP[idx === -1 ? RAMP.length - 1 : idx];
  };
  const active = rows.find((r) => r.code === selected);
  const ranked = [...rows].filter((r) => r[metricId] !== null && r[metricId] !== undefined).sort((a, b) => b[metricId] - a[metricId]);

  return (
    <div className="atl-page">
      <section className="panel">
        <div className="panel-heading">
          <div><p className="eyebrow">STATE VIEW · BANK DATA AS OF {fmt.date(state.data.as_of_report_date).toUpperCase()}</p><h2>{metric.label}</h2></div>
          <select value={metricId} onChange={(e) => setMetricId(e.target.value)} aria-label="Map measure">
            {METRICS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </div>
        <div className="atl-map-layout">
          <div className="atl-tilemap" role="list" aria-label={`Map of ${metric.label} by state`}>
            {rows.filter((r) => GRID[r.code]).map((r) => {
              const [col, row] = GRID[r.code];
              const fill = colorFor(r[metricId]);
              const dark = RAMP.indexOf(fill) >= 3;
              return (
                <button key={r.code} type="button" role="listitem" className={`atl-tile ${selected === r.code ? 'selected' : ''}`}
                  style={{ gridColumn: col + 1, gridRow: row + 1, background: fill, color: dark ? '#fff' : '#17243a' }}
                  onClick={() => setSelected(r.code)} title={`${r.name}: ${metric.format(r[metricId])}`} aria-label={`${r.name}: ${metric.format(r[metricId])}`}>
                  <strong>{r.code}</strong><span>{metric.format(r[metricId])}</span>
                </button>
              );
            })}
          </div>
          <aside className="atl-state-detail">
            {active ? (
              <>
                <h3>{active.name}</h3>
                <dl>
                  <dt>Insured banks headquartered</dt><dd>{active.banks}</dd>
                  <dt>Their total assets</dt><dd>{fmt.bn(active.assets_bn)}</dd>
                  <dt>Banks in national top 10% of scores</dt><dd>{active.high_risk_banks} ({fmt.pct(active.high_risk_share, 0)})</dd>
                  <dt>Unemployment rate</dt><dd>{fmt.pct(active.unemployment, 1)} <small>{active.unemployment_month}</small></dd>
                  <dt>12-month change</dt><dd>{METRICS[2].format(active.unemployment_change_12m)}</dd>
                  <dt>Bank failures since 2008</dt><dd>{active.failures_since_2008} ({fmt.bn(active.failed_assets_since_2008_bn)} assets)</dd>
                </dl>
              </>
            ) : <p className="atl-empty">Select a state for its banking and labor-market profile.</p>}
            <div className="atl-ramp" aria-hidden="true">{RAMP.map((c) => <i key={c} style={{ background: c }} />)}</div>
            <small className="atl-fine">Lighter = lower, darker = higher (seven equal-count groups).</small>
          </aside>
        </div>
      </section>
      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">TABLE VIEW</p><h2>All states, ranked</h2></div></div>
        <div className="atl-table-wrap atl-tall">
          <table className="atl-table">
            <thead><tr><th>#</th><th>State</th><th className="num">{metric.label}</th><th className="num">Banks</th><th className="num">Unemployment</th><th className="num">Failures since 2008</th></tr></thead>
            <tbody>
              {ranked.map((r, i) => (
                <tr key={r.code}><td>{i + 1}</td><td>{r.name}</td><td className="num">{metric.format(r[metricId])}</td><td className="num">{r.banks}</td><td className="num">{fmt.pct(r.unemployment, 1)}</td><td className="num">{r.failures_since_2008}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="panel-description">Sources: FDIC BankFind Suite (bank reports and failures, by headquarters state); U.S. Bureau of Labor Statistics state unemployment via FRED.</p>
      </section>
    </div>
  );
}
