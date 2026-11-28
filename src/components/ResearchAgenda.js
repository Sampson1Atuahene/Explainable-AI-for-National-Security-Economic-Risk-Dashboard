import React from 'react';
import { Activity, BrainCircuit, Landmark, Network, ShieldCheck } from 'lucide-react';

const RESEARCH_AREAS = [
  {
    icon: Activity,
    title: 'Systemic financial-risk early warning',
    status: 'Research direction',
    summary: 'Develop interpretable predictive models that combine macroeconomic and banking data to identify emerging financial stress and make the signals traceable to their inputs.',
    methods: 'Proposed: longitudinal banking data, time-series features, explainable machine learning, and outcome-based validation.',
    current: 'Prototype today: public country-level indicators and a transparent weighted screening index. No bank-level model or crisis probability is implemented.',
  },
  {
    icon: BrainCircuit,
    title: 'Macroeconomic policy evaluation',
    status: 'Research direction',
    summary: 'Study how fiscal and monetary policy conditions relate to inflation, employment, growth, and financial stability, with evidence that analysts can inspect.',
    methods: 'Proposed: econometric analysis and interpretable predictive methods using well-documented macroeconomic data.',
    current: 'Prototype today: annual reported indicators and exploratory trend projections. No causal policy effect is estimated.',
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
          <p>ATLAS translates Dr. Atuahene’s proposed research direction into a transparent public prototype. The agenda integrates explainable AI with advanced quantitative and machine-learning methods to detect systemic financial risk, evaluate macroeconomic policy impacts, and strengthen data-driven decisions in the United States.</p>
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
          <p>The prototype is not a trained or validated AI system, bank-solvency assessment, real-time monitor, or policy-causality engine. Future model claims require suitable data, transparent evaluation, and independent validation.</p>
        </div>
      </section>
    </section>
  );
}

export default ResearchAgenda;
