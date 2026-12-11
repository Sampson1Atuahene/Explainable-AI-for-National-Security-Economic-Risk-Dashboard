import React from 'react';
import { Activity, BrainCircuit, Landmark, Network, ShieldCheck } from 'lucide-react';

const RESEARCH_AREAS = [
  {
    icon: Activity,
    title: 'Systemic financial-risk early warning',
    status: 'Implemented · expanding',
    summary: 'Develop interpretable predictive models that combine macroeconomic and banking data to identify emerging financial stress and make the signals traceable to their inputs.',
    methods: 'Proposed: longitudinal banking data, time-series features, explainable machine learning, and outcome-based validation.',
    current: 'Implemented: an XGBoost bank early-warning model on FDIC Call Reports with TreeSHAP explanations and out-of-time validation, plus a U.S. stress composite with exact attribution. Next: add supervisory-style peer groups and liquidity data.',
  },
  {
    icon: BrainCircuit,
    title: 'Macroeconomic policy evaluation',
    status: 'Research direction',
    summary: 'Study how fiscal and monetary policy conditions relate to inflation, employment, growth, and financial stability, with evidence that analysts can inspect.',
    methods: 'Proposed: econometric analysis and interpretable predictive methods using well-documented macroeconomic data.',
    current: 'Today: annual indicators, Federal Reserve stress and credit series, and state labor-market data. No causal policy effect is estimated yet.',
  },
  {
    icon: Network,
    title: 'Economic-security vulnerability monitoring',
    status: 'Future research',
    summary: 'Explore explainable monitoring of vulnerabilities across financial networks and global supply chains to support resilient, evidence-based decision-making.',
    methods: 'Would require appropriately governed network, supply-chain, and event data, plus independent evaluation.',
    current: 'Prototype today: no real-time network, supply-chain, or security-event feed is connected.',
  },
];

function ResearchAgenda() {
  return (
    <section aria-label="Research agenda" className="research-agenda-page">
      <section className="panel research-agenda-hero">
        <div className="research-agenda-icon"><Landmark size={22} /></div>
        <div>
          <p className="eyebrow">DR. SAMPSON ATUAHENE · RESEARCH PROGRAM</p>
          <h2>Explainable AI for financial stability and economic resilience</h2>
          <p>ATLAS puts Dr. Atuahene’s research direction into a transparent public application. The agenda integrates explainable AI with advanced quantitative and machine-learning methods to detect systemic financial risk, evaluate macroeconomic policy impacts, and strengthen data-driven decisions in the United States.</p>
        </div>
      </section>

      <div className="research-area-grid">
        {RESEARCH_AREAS.map(({ icon: Icon, title, status, summary, methods, current }) => (
          <article className="panel research-area-card" key={title}>
            <div className="research-area-card-heading">
              <span className="methodology-icon"><Icon size={18} /></span>
              <span className="research-status">{status}</span>
            </div>
            <h3>{title}</h3>
            <p>{summary}</p>
            <div className="research-detail"><strong>Research pathway</strong><span>{methods}</span></div>
            <div className="research-detail"><strong>ATLAS status</strong><span>{current}</span></div>
          </article>
        ))}
      </div>

      <section className="panel research-governance">
        <ShieldCheck size={19} />
        <div>
          <strong>Evidence first; claims stay proportional to implementation.</strong>
          <p>Every model result is published with its validation metrics, data sources and limitations. ATLAS is not a bank-solvency assessment, supervisory rating, real-time monitor or policy-causality engine, and it has not been independently validated.</p>
        </div>
      </section>
    </section>
  );
}

export default ResearchAgenda;
