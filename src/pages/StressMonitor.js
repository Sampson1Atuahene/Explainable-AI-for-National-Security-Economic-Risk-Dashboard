import React, { useMemo, useState } from 'react';
import {
  Bar, BarChart, Cell, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { ExternalLink } from 'lucide-react';
import { COLORS, DataStatus, fmt, useAtlasData, useIsNarrow } from '../utils/useAtlasData';

const BAND_LABEL = { low: 'Low', normal: 'Normal', elevated: 'Elevated', high: 'High' };
const RANGES = [{ id: 'all', label: 'Since 2000', from: '2000-01' }, { id: '10y', label: '10 years', years: 10 }, { id: '3y', label: '3 years', years: 3 }];

function startMonth(range, latestMonth) {
  if (range.from) return range.from;
  const [y, m] = latestMonth.split('-').map(Number);
  return `${y - range.years}-${String(m).padStart(2, '0')}`;
}

function ContributionTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const c = payload[0].payload;
  return (
    <div className="atl-tooltip">
      <strong>{c.title}</strong>
      <span>Contribution: {c.contribution > 0 ? '+' : ''}{c.contribution.toFixed(2)}</span>
      <span>Standardized level (z): {c.z.toFixed(2)}</span>
      <span>Latest value: {fmt.num(c.latest_value, 2)} {c.unit} ({fmt.date(c.latest_observation_date)})</span>
    </div>
  );
}

function HistoryTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="atl-tooltip">
      <strong>{fmt.date(label)}</strong>
      <span>Composite: {payload[0].value > 0 ? '+' : ''}{payload[0].value.toFixed(2)} SD</span>
    </div>
  );
}

function Sparkline({ history }) {
  const data = history.slice(-60).map(([month, value]) => ({ month, value }));
  return (
    <ResponsiveContainer width="100%" height={34}>
      <LineChart data={data} margin={{ top: 3, right: 2, bottom: 3, left: 2 }}>
        <YAxis hide domain={['auto', 'auto']} />
        <Line dataKey="value" stroke={COLORS.lower} strokeWidth={1.5} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export default function StressMonitor() {
  const state = useAtlasData('stress.json');
  const [rangeId, setRangeId] = useState('all');
  const narrow = useIsNarrow();
  const data = state.data;

  const history = useMemo(() => {
    if (!data) return [];
    const from = startMonth(RANGES.find((r) => r.id === rangeId), data.latest_month);
    return data.composite.history.filter(([m]) => m >= from).map(([month, value]) => ({ month, value }));
  }, [data, rangeId]);

  if (!data) return <DataStatus state={state} what="financial stress data" />;

  const contributions = data.components.filter((c) => c.contribution !== null);
  const composite = data.composite;
  const yMax = Math.max(2.5, Math.ceil(Math.max(...history.map((d) => d.value)) * 2) / 2);
  const yMin = Math.min(-1.5, Math.floor(Math.min(...history.map((d) => d.value)) * 2) / 2);

  return (
    <div className="atl-page">
      <section className="atl-hero panel">
        <div className={`atl-hero-score band-${composite.band}`}>
          <span className="eyebrow">U.S. FINANCIAL STRESS COMPOSITE · {fmt.date(data.latest_month).toUpperCase()}</span>
          <strong>{composite.latest > 0 ? '+' : ''}{composite.latest.toFixed(2)}<small> SD</small></strong>
          <span className="atl-band">{BAND_LABEL[composite.band]} stress · {composite.percentile.toFixed(0)}th percentile since 1990</span>
        </div>
        <div className="atl-hero-text">
          <p className="eyebrow">PLAIN-LANGUAGE EXPLANATION</p>
          <p>{data.explanation}</p>
          <p className="atl-fine">
            {composite.components_used} public indicators from the Federal Reserve System and the Bureau of Labor Statistics.
            Each is standardized over 1990 to today, so 0 is the historical average and +1 is one standard deviation more stress.
            The composite is their simple average, so the bar chart below adds up exactly to the headline number.
            {data.correlation_with_stlfsi !== null && ` Excluding the St. Louis Fed index itself, the other components track that index with a correlation of ${data.correlation_with_stlfsi.toFixed(2)}.`}
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div><p className="eyebrow">HISTORY</p><h2>Composite stress, monthly</h2></div>
          <div className="atl-segmented" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button key={r.id} type="button" className={r.id === rangeId ? 'active' : ''} onClick={() => setRangeId(r.id)}>{r.label}</button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={history} margin={{ top: 10, right: 16, bottom: 0, left: -12 }}>
            <CartesianGrid stroke={COLORS.grid} vertical={false} />
            <ReferenceArea y1={1} y2={yMax} fill="#e0484a" fillOpacity={0.05} />
            <ReferenceLine y={0} stroke="#b8c2cf" />
            <XAxis dataKey="month" tickFormatter={(m) => m.slice(0, 4)} minTickGap={40} tick={{ fontSize: 10, fill: COLORS.muted }} axisLine={false} tickLine={false} />
            <YAxis domain={[yMin, yMax]} tick={{ fontSize: 10, fill: COLORS.muted }} axisLine={false} tickLine={false} />
            <Tooltip content={<HistoryTooltip />} />
            <Line dataKey="value" stroke={COLORS.ink} strokeWidth={2} dot={false} isAnimationActive={false} />
            {data.episodes.filter((e) => history.some((h) => h.month === e.month)).map((e) => (
              <ReferenceLine key={e.month} x={e.month} stroke={COLORS.raise} strokeDasharray="3 3"
                label={narrow ? undefined : { value: e.label, position: 'insideTopLeft', fontSize: 10, fill: '#45546a' }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
        <p className="panel-description">Shaded area: above +1 SD (high stress). Dashed lines mark well-known stress episodes for calibration: {data.episodes.map((e) => `${e.label} (${fmt.date(e.month)})`).join(', ')}.</p>
      </section>

      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">ATTRIBUTION</p><h2>What is driving the reading</h2></div></div>
        <div className="atl-legend"><span><i style={{ background: COLORS.raise }} /> Adds to stress</span><span><i style={{ background: COLORS.lower }} /> Eases stress</span></div>
        <ResponsiveContainer width="100%" height={Math.max(220, contributions.length * (narrow ? 46 : 36))}>
          <BarChart data={contributions} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 8 }} barCategoryGap={6}>
            <CartesianGrid stroke={COLORS.grid} horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 10, fill: COLORS.muted }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="title" width={narrow ? 118 : 230} tick={{ fontSize: narrow ? 9 : 10.5, fill: COLORS.ink }} axisLine={false} tickLine={false} />
            <ReferenceLine x={0} stroke="#9aa6b5" />
            <Tooltip content={<ContributionTooltip />} cursor={{ fill: '#f3f6fa' }} />
            <Bar dataKey="contribution" radius={[0, 4, 4, 0]} isAnimationActive={false}>
              {contributions.map((c) => <Cell key={c.id} fill={c.contribution >= 0 ? COLORS.raise : COLORS.lower} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">COMPONENTS</p><h2>Indicators and sources</h2></div></div>
        <div className="atl-table-wrap">
          <table className="atl-table">
            <thead><tr><th>Indicator</th><th>Latest</th><th>As of</th><th className="num">z-score</th><th>Last 5 years</th><th>Source</th></tr></thead>
            <tbody>
              {data.components.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.title}</strong><small>{c.group}{c.higher_means_more_stress ? '' : ' · lower value = more stress'}</small></td>
                  <td>{fmt.num(c.latest_value, 2)} <small>{c.unit}</small></td>
                  <td>{fmt.date(c.latest_observation_date)}</td>
                  <td className="num">{c.z === null ? '—' : c.z.toFixed(2)}</td>
                  <td className="atl-spark"><Sparkline history={c.history} /></td>
                  <td><a href={c.url} target="_blank" rel="noreferrer">{c.source} <ExternalLink size={11} /></a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="panel-description">Data: Federal Reserve Bank of St. Louis (FRED), Federal Reserve Bank of Chicago, Federal Reserve Board, U.S. Bureau of Labor Statistics. Rebuilt weekly; generated {fmt.date(data.generated_utc?.slice(0, 10))}.</p>
      </section>
    </div>
  );
}
