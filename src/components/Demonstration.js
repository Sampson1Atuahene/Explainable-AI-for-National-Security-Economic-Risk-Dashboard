import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Clock3,
  Eye,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';

const WALKTHROUGH = [
  {
    number: '01',
    duration: '1 min',
    title: 'Start with observed public indicators',
    detail: 'Open the Financial risk view. Select a country and review the latest reported macroeconomic and banking observations, their periods, and source links.',
    destination: 'overview',
    action: 'Open financial risk',
    icon: BarChart3,
  },
  {
    number: '02',
    duration: '1 min',
    title: 'Show how the screen is explained',
    detail: 'Review the weighted drivers, then click an information button or chart point. Explain that these are rule-based contributions and annual observations, not causal findings.',
    destination: 'overview',
    action: 'View explainable analysis',
    icon: Eye,
  },
  {
    number: '03',
    duration: '1 min',
    title: 'Demonstrate the trend projection',
    detail: 'Open Risk projections and switch among 1-, 3-, and 5-year horizons. Explain that this is linear extrapolation, not a trained or validated early-warning model.',
    destination: 'predictions',
    action: 'Open risk projections',
    icon: BarChart3,
  },
  {
    number: '04',
    duration: '1 min',
    title: 'Connect the prototype to the research plan',
    detail: 'Present the Research agenda and Methodology pages. They distinguish current public-data capabilities from proposed early-warning, policy-evaluation, and economic-security research.',
    destination: 'research',
    action: 'Open research agenda',
    icon: ShieldCheck,
  },
];

function Demonstration({
  onNavigate,
  coverage,
  indicatorCount,
  lastRefreshed,
  fxData,
  fxError,
  fxLoading,
  assistantConfigured,
}) {
  const dataState = lastRefreshed
    ? `Retrieved ${lastRefreshed.toLocaleString()}`
    : 'Waiting for the public data request to finish';

  return (
    <section aria-label="Project demonstration guide" className="demonstration-page">
      <section className="panel demonstration-hero">
        <div className="demonstration-hero-icon"><Clock3 size={22} /></div>
        <div>
          <p className="eyebrow">ATLAS · NIW RESEARCH PROTOTYPE</p>
          <h2>A clear, evidence-led walkthrough</h2>
          <p>Use this short tour to show what the app currently does, where its data come from, and how the implementation relates to Dr. Sampson Atuahene’s proposed research. The tour labels research goals separately from working features.</p>
          <button className="button button-primary demo-start-button" onClick={() => onNavigate('overview')} type="button">
            Start with the live overview <ArrowRight size={14} />
          </button>
        </div>
      </section>

      <section aria-label="Current live data status" className="panel demo-status-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">BEFORE YOU PRESENT</p>
            <h2>Check today’s demo status</h2>
          </div>
          <span className="source-pill"><span className={`status-dot ${coverage ? '' : 'offline'}`} />Public sources</span>
        </div>
        <div className="demo-status-grid">
          <div><span>World Bank indicators</span><strong>{coverage} / {indicatorCount} available</strong></div>
          <div><span>Latest data refresh</span><strong>{dataState}</strong></div>
          <div><span>FX reference feed</span><strong>{fxError ? 'Unavailable' : fxLoading ? 'Loading' : fxData ? `Available · ${fxData.date}` : 'Not available'}</strong></div>
          <div><span>Live web assistant</span><strong>{assistantConfigured ? 'Worker URL configured' : 'Not configured yet'}</strong></div>
        </div>
        {fxError && <p className="demo-status-note error-text">FX feed reported: {fxError}</p>}
      </section>

      <section className="demo-walkthrough">
        {WALKTHROUGH.map(({ number, duration, title, detail, destination, action, icon: Icon }) => (
          <article className="panel demo-step" key={number}>
            <div className="demo-step-topline"><span>{number}</span><small>{duration}</small></div>
            <div className="demo-step-icon"><Icon size={18} /></div>
            <h3>{title}</h3>
            <p>{detail}</p>
            <button className="text-button" onClick={() => onNavigate(destination)} type="button">
              {action} <ArrowRight size={13} />
            </button>
          </article>
        ))}
      </section>

      <section className="panel demo-assistant-note">
        <MessageCircle size={18} />
        <div>
          <strong>Optional: demonstrate Ask ATLAS</strong>
          <p>{assistantConfigured
            ? 'The search assistant endpoint is configured. Ask a general, non-sensitive question and show its linked web sources; verify the sources before relying on the summary.'
            : 'The assistant interface is present, but live web search is not yet configured. Deploy the Cloudflare Worker and add its URL before presenting it as an active capability.'}</p>
        </div>
      </section>

      <section className="demo-caveat">
        <ShieldCheck size={17} />
        <div>
          <strong>Recommended description to reviewers</strong>
          <p>“ATLAS is a research prototype demonstrating transparent public-data screening and experimental trend projections. It is not a deployed operational warning system, a trained or validated AI model, a bank-specific risk assessment, or a source of classified or real-time intelligence.”</p>
        </div>
      </section>
    </section>
  );
}

export default Demonstration;
