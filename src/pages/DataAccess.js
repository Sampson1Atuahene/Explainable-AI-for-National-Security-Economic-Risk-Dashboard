import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Copy, Download } from 'lucide-react';
import { COLORS, DataStatus, dataUrl, fmt, useAtlasData } from '../utils/useAtlasData';

const REPO = 'https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard';
const SITE = 'https://sampson1atuahene.github.io/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/';

const FILES = [
  ['stress.json', 'U.S. financial stress composite: history, components, z-scores and exact contributions'],
  ['stress_composite.csv', 'Monthly composite values (standard deviations from the 1990–present average)'],
  ['bank_model.json', 'Bank model card: features, validation metrics, backtest case studies, global importance'],
  ['banks_latest.json', 'Latest score, percentile and top TreeSHAP factors for every FDIC-insured bank'],
  ['banks_latest.csv', 'Latest scores with all model input ratios (spreadsheet-friendly)'],
  ['states.json', 'State bank counts, assets, high-score share, unemployment and failure history'],
  ['states.csv', 'Same state table as CSV'],
  ['failures.json', 'FDIC-insured bank failures since 2000 with annual totals'],
  ['failures.csv', 'Failure list as CSV'],
  ['manifest.json', 'Build time and status of each data section'],
];

function CopyBlock({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }).catch(() => {});
  };
  return (
    <div className="atl-code">
      <pre>{text}</pre>
      <button type="button" onClick={copy} aria-label="Copy to clipboard"><Copy size={12} /> {copied ? 'Copied' : 'Copy'}</button>
    </div>
  );
}

export default function DataAccess() {
  const manifest = useAtlasData('manifest.json');
  const failures = useAtlasData('failures.json');
  const year = new Date().getFullYear();
  const bibtex = `@software{atuahene_atlas_${year},
  author  = {Atuahene, Sampson},
  title   = {{ATLAS}: Explainable {AI} for U.S. Economic Resilience},
  year    = {${year}},
  url     = {${REPO}},
  note    = {Web application: ${SITE}}
}`;
  const apiExample = `// JavaScript: load the latest bank scores
const url = "${SITE}data/banks_latest.json";
const { columns, rows } = await (await fetch(url)).json();

# Python
import pandas as pd
banks = pd.read_csv("${SITE}data/banks_latest.csv")`;

  return (
    <div className="atl-page">
      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">OPEN DATA</p><h2>Download every number shown in this application</h2></div></div>
        <DataStatus state={manifest} what="data manifest" />
        {manifest.data && (
          <p className="panel-description">
            Last rebuilt {fmt.date(manifest.data.generated_utc?.slice(0, 10))} from FDIC and Federal Reserve sources
            {manifest.data.failed_sections?.length ? ` (sections kept from the previous build: ${manifest.data.failed_sections.join(', ')})` : ''}.
            Files are static, free to use and stable at the addresses below.
          </p>
        )}
        <div className="atl-files">
          {FILES.map(([file, description]) => (
            <a key={file} className="atl-file" href={dataUrl(file)} download>
              <Download size={14} />
              <span><strong>{file}</strong><small>{description}</small></span>
            </a>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">USE IN YOUR OWN WORK</p><h2>Load the data programmatically</h2></div></div>
        <CopyBlock text={apiExample} />
        <p className="panel-description">To rebuild every file from the original public sources: <code>pip install -r pipeline/requirements.txt</code> then <code>python pipeline/build_data.py --out public/data</code>. An automated job does this every week and republishes the site.</p>
      </section>

      {failures.data && (
        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">CONTEXT</p><h2>FDIC-insured bank failures per year</h2></div></div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={failures.data.by_year} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
              <CartesianGrid stroke={COLORS.grid} vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 10, fill: COLORS.muted }} axisLine={false} tickLine={false} minTickGap={12} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: COLORS.muted }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value, name, item) => [`${value} banks · ${fmt.bn(item.payload.assets_bn)} assets`, 'Failures']} cursor={{ fill: '#f3f6fa' }} />
              <Bar dataKey="failures" fill={COLORS.lower} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
          <p className="panel-description">Source: FDIC failed-bank list (resolutions classified as failures).</p>
        </section>
      )}

      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">CITATION</p><h2>How to cite</h2></div></div>
        <CopyBlock text={bibtex} />
        <p className="panel-description">Source code, model card and citation file: <a href={REPO} target="_blank" rel="noreferrer">{REPO.replace('https://', '')}</a></p>
      </section>
    </div>
  );
}
