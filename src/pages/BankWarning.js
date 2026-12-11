import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ExternalLink, Search } from 'lucide-react';
import { COLORS, DataStatus, fmt, useAtlasData, useIsNarrow } from '../utils/useAtlasData';

const PAGE_SIZE = 20;
const SORTS = {
  assets: { label: 'Largest banks first', fn: (a, b) => b[3] - a[3] },
  percentile: { label: 'Highest model percentile first', fn: (a, b) => b[4] - a[4] },
  name: { label: 'Name A–Z', fn: (a, b) => a[1].localeCompare(b[1]) },
};

function featureText(feature, value) {
  if (value === null || value === undefined) return 'not reported';
  if (feature.key === 'log_assets') return fmt.bn(10 ** value / 1e9);
  return `${Number(value).toFixed(1)}${feature.unit.startsWith('%') ? '%' : ` ${feature.unit}`}`;
}

function DriverBars({ drivers, features }) {
  return (
    <ul className="atl-drivers">
      {drivers.map(([index, effect, value]) => {
        const feature = features[index];
        const width = Math.min(100, Math.abs(effect) * 40);
        return (
          <li key={index}>
            <div className="atl-driver-head">
              <strong>{feature.label}</strong>
              <span className={effect >= 0 ? 'raise' : 'lower'}>{effect >= 0 ? 'raises' : 'lowers'} risk ({effect >= 0 ? '+' : ''}{effect.toFixed(2)})</span>
            </div>
            <div className="atl-driver-track"><i className={effect >= 0 ? 'raise' : 'lower'} style={{ width: `${Math.max(width, 3)}%` }} /></div>
            <small>This bank: {featureText(feature, value)} · median bank: {featureText(feature, feature.median_latest)}</small>
          </li>
        );
      })}
    </ul>
  );
}

function BankDetail({ bank, features, asOf }) {
  const [cert, name, state, assets, score, percentile, drivers] = bank;
  return (
    <div className="atl-bank-detail">
      <div className="atl-bank-head">
        <div>
          <h3>{name}</h3>
          <p>{state} · {fmt.bn(assets)} total assets · FDIC certificate {cert}</p>
        </div>
        <div className="atl-bank-score">
          <strong>{percentile.toFixed(0)}<small>th</small></strong>
          <span>percentile of {fmt.date(asOf)} model scores</span>
        </div>
      </div>
      {bank[7] && <p className="atl-fine"><strong>This bank failed on {fmt.date(bank[7])}, after the report scored here.</strong></p>}
      <p className="atl-fine">Model score {fmt.prob(score)}: the estimated chance, from public financial ratios alone, that a bank with this profile fails within 12 months. Most banks score well below 1%.</p>
      <p className="eyebrow">WHY THIS SCORE · TOP FACTORS (TreeSHAP, log-odds)</p>
      <DriverBars drivers={drivers} features={features} />
      <a className="atl-link" href={`https://banks.data.fdic.gov/bankfind-suite/bankfind/details/${cert}`} target="_blank" rel="noreferrer">
        Official FDIC BankFind record <ExternalLink size={11} />
      </a>
    </div>
  );
}

export default function BankWarning() {
  const metaState = useAtlasData('bank_model.json');
  const banksState = useAtlasData('banks_latest.json');
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [sort, setSort] = useState('assets');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const narrow = useIsNarrow();
  const detailRef = useRef(null);

  useEffect(() => {
    // On one-column layouts the explanation sits below the table: bring it into view.
    if (selected !== null && window.matchMedia?.('(max-width: 1150px)').matches) {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selected]);

  const meta = metaState.data;
  const rows = banksState.data?.rows;

  const states = useMemo(() => (rows ? [...new Set(rows.map((r) => r[2]))].sort() : []), [rows]);
  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.trim().toLowerCase();
    return rows
      .filter((r) => (!stateFilter || r[2] === stateFilter) && (!q || r[1].toLowerCase().includes(q) || String(r[0]) === q))
      .sort(SORTS[sort].fn);
  }, [rows, query, stateFilter, sort]);

  if (!meta || !rows) return <DataStatus state={metaState.error ? metaState : banksState} what="bank model" />;

  const v = meta.validation;
  const features = meta.features;
  const pageRows = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const active = selected !== null ? rows.find((r) => r[0] === selected) : null;
  const importance = meta.global_importance.slice(0, 10).map((g) => ({
    ...g, label: features.find((f) => f.key === g.feature)?.label || g.feature,
  }));

  return (
    <div className="atl-page">
      <section className="atl-kpis">
        <div className="panel atl-kpi"><span className="eyebrow">BANKS SCORED</span><strong>{rows.length.toLocaleString()}</strong><small>FDIC-insured, report date {fmt.date(meta.as_of_report_date)}</small></div>
        <div className="panel atl-kpi"><span className="eyebrow">OUT-OF-TIME ROC AUC</span><strong>{fmt.num(v.roc_auc, 3)}</strong><small>vs {fmt.num(v.baseline_roc_auc, 3)} for a two-ratio baseline</small></div>
        <div className="panel atl-kpi"><span className="eyebrow">FAILURES CAUGHT IN TOP 5%</span><strong>{v.share_flagged_top_5pct === undefined ? '—' : fmt.pct(v.share_flagged_top_5pct * 100, 0)}</strong><small>of bank-quarters that failed within 12 months, {v.test_period}</small></div>
        <div className="panel atl-kpi"><span className="eyebrow">AVERAGE PRECISION</span><strong>{fmt.num(v.average_precision, 3)}</strong><small>base rate {v.base_rate === undefined ? '—' : fmt.pct(v.base_rate * 100, 2)} · baseline {fmt.num(v.baseline_average_precision, 3)}</small></div>
      </section>

      <section className="panel atl-explainer">
        <p className="eyebrow">HOW IT WORKS</p>
        <p>
          A gradient-boosted tree model learns which combinations of {features.length} public Call Report ratios appeared in the
          {` ${v.train_failures?.toLocaleString() ?? ''}`} quarterly reports filed within a year before a bank failure in {v.train_period}. It is then tested only on later reports
          ({v.test_period}) that it never saw, which include the 2023 regional bank failures. Each bank's score is split
          into exact per-factor contributions with TreeSHAP, so every number can be traced to the ratios behind it.
        </p>
        {meta.scope && (
          <p className="atl-fine">
            Scope: banks with less than {fmt.bn(meta.scope.max_assets_bn)} in assets. The {meta.scope.excluded_latest.length} largest banks
            {meta.scope.excluded_latest.length ? ` (${meta.scope.excluded_latest.map((b) => b.name).join(', ')})` : ''} are not scored: the data hold almost
            no failures of comparable size, and these banks are assessed in the Federal Reserve's supervisory stress tests.
          </p>
        )}
        <p className="atl-fine">Research screening tool built only on public data. It is not a supervisory (CAMELS) rating, a credit rating or a statement about any bank's safety, and most deposits are protected by FDIC insurance up to the legal limit.</p>
      </section>

      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">LOOK UP A BANK</p><h2>Scores and explanations for every insured bank</h2></div></div>
        <div className="atl-controls">
          <label className="atl-search"><Search size={14} /><input value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} placeholder="Bank name or FDIC certificate" aria-label="Search banks" /></label>
          <select value={stateFilter} onChange={(e) => { setStateFilter(e.target.value); setPage(0); }} aria-label="State">
            <option value="">All states</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(0); }} aria-label="Sort">
            {Object.entries(SORTS).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
          </select>
        </div>
        <div className="atl-split">
          <div className="atl-table-wrap">
            <table className="atl-table atl-clickable">
              <thead><tr><th>Bank</th><th>State</th><th className="num">Assets</th><th className="num">Percentile</th></tr></thead>
              <tbody>
                {pageRows.map((r) => (
                  <tr key={r[0]} className={selected === r[0] ? 'selected' : ''} onClick={() => setSelected(r[0])} tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(r[0]); } }}>
                    <td><strong>{r[1]}</strong>{r[7] && <small>Failed {fmt.date(r[7])}</small>}</td><td>{r[2]}</td><td className="num">{fmt.bn(r[3])}</td>
                    <td className="num"><span className={`atl-pill ${r[5] >= 99 ? 'p-high' : r[5] >= 90 ? 'p-mid' : 'p-low'}`}>{r[5].toFixed(0)}</span></td>
                  </tr>
                ))}
                {!pageRows.length && <tr><td colSpan={4}>No banks match.</td></tr>}
              </tbody>
            </table>
            <div className="atl-pager">
              <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page + 1} of {pages} · {filtered.length.toLocaleString()} banks</span>
              <button type="button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
          <div ref={detailRef}>
            {active
              ? <BankDetail bank={active} features={features} asOf={meta.as_of_report_date} />
              : <div className="atl-empty">Select a bank to see its score and the financial ratios that explain it.</div>}
          </div>
        </div>
      </section>

      {meta.case_studies?.length > 0 && (
        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">BACKTEST CASE STUDIES</p><h2>How failed banks scored in their last report before failure</h2></div></div>
          <p className="panel-description">These banks were outside the evaluation model's training period. Percentile is relative to all banks reporting the same quarter.</p>
          <div className="atl-table-wrap">
            <table className="atl-table">
              <thead><tr><th>Bank</th><th>Failed</th><th className="num">Assets</th><th>Report used</th><th className="num">Percentile</th><th>Top factors</th></tr></thead>
              <tbody>
                {meta.case_studies.slice(0, 12).map((c) => (
                  <tr key={c.cert}>
                    <td><strong>{c.name}</strong><small>{c.city_state}</small></td>
                    <td>{fmt.date(c.fail_date)}</td>
                    <td className="num">{fmt.bn(c.assets_bn)}</td>
                    <td>{fmt.date(c.report_date)}</td>
                    <td className="num"><span className={`atl-pill ${c.percentile >= 99 ? 'p-high' : c.percentile >= 90 ? 'p-mid' : 'p-low'}`}>{c.percentile.toFixed(1)}</span></td>
                    <td><small>{c.drivers.slice(0, 3).map(([i, e]) => `${features[i].label} ${e >= 0 ? '↑' : '↓'}`).join(' · ')}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">GLOBAL EXPLANATION</p><h2>Factors with the most influence across all banks</h2></div></div>
        <ResponsiveContainer width="100%" height={importance.length * 30 + 30}>
          <BarChart data={importance} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }} barCategoryGap={6}>
            <CartesianGrid stroke={COLORS.grid} horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 10, fill: COLORS.muted }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="label" width={narrow ? 110 : 210} tick={{ fontSize: narrow ? 9 : 10.5, fill: COLORS.ink }} axisLine={false} tickLine={false} />
            <Tooltip formatter={(value) => [Number(value).toFixed(3), 'Mean |SHAP|']} cursor={{ fill: '#f3f6fa' }} />
            <Bar dataKey="mean_abs_shap" radius={[0, 4, 4, 0]} isAnimationActive={false}>
              {importance.map((g) => <Cell key={g.feature} fill={COLORS.lower} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <p className="panel-description">Mean absolute TreeSHAP value on the training data (log-odds). Sources: FDIC BankFind Suite financial reports and failed-bank list.</p>
      </section>
    </div>
  );
}
