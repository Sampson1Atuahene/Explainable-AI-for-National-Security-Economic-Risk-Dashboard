import React from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Database,
  Download,
  FileCheck2,
  Scale,
  ShieldCheck,
} from 'lucide-react';

function Methodology({ geography, coverage, indicatorCount, indicators, lastRefreshed }) {
  const coverageRate = indicatorCount ? Math.round((coverage / indicatorCount) * 100) : 0;
  const downloadMethodology = async () => {
    const { jsPDF } = await import('jspdf');
    const document = new jsPDF();
    document.setProperties({
      title: 'ATLAS Methodology and Data Dictionary',
      author: 'Dr. Sampson Atuahene',
      subject: 'Public macro-financial screening prototype',
    });
    let y = 20;
    const addText = (text, fontSize = 10) => {
      document.setFontSize(fontSize);
      const lines = document.splitTextToSize(text, 178);
      const height = lines.length * 5 + 2;
      if (y + height > 275) {
        document.addPage();
        y = 20;
      }
      document.text(lines, 16, y);
      y += height;
    };

    addText('ATLAS Methodology and Data Dictionary', 18);
    addText('Prepared by Dr. Sampson Atuahene, Founder, Mercyhurst University');
    addText(`Generated: ${new Date().toLocaleString()}`);
    addText('Purpose: public-data research tools for U.S. financial stability: a rule-based macro screen, a U.S. financial stress composite with exact attribution, and an explainable bank early-warning model. None is a credit rating, supervisory rating or regulatory assessment.');
    addText('Screening method: indicators with defined rules are mapped to a 0-10 scale, then combined using the configured weights. Available weights are renormalized when observations are missing.');
    addText('Data dictionary:');
    indicators.forEach((indicator) => {
      addText(`${indicator.name} (${indicator.unit}); source: World Bank Open Data; frequency: annual; series: ${indicator.code}; risk weight: ${indicator.weight ? `${(indicator.weight * 100).toFixed(0)}%` : 'context only'}.`);
    });
    addText('FX reference rates: Frankfurter / European Central Bank; daily; USD base; no World Bank series code.');
    addText('Stress composite: eight Federal Reserve and BLS series (FRED), each standardized over 1990 to present with higher values meaning more stress; the composite is their average, so each component contributes exactly z/n.');
    addText('Bank early-warning model: gradient-boosted trees (XGBoost) on 17 FDIC Call Report ratios; label = failure within 12 months; evaluation model trained on reports to 2020 and tested out-of-time on later reports; per-bank explanations are exact TreeSHAP values. Validation metrics are published in bank_model.json and on the Bank early warning page. The macro screen contributions are weighted-index contributions, not SHAP values.');
    addText('Model risk: the project follows the documentation, outcomes-analysis and monitoring practices described in Federal Reserve SR 11-7 but has not been independently validated, and does not claim compliance.');
    document.save(`atlas-methodology-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <section className="methodology-page" aria-label="Methodology and governance">
      <div className="methodology-hero panel">
        <div>
          <p className="eyebrow">MODEL GOVERNANCE</p>
          <h2>Transparent by design</h2>
          <p>ATLAS applies explainable AI to systemic financial-risk detection and macroeconomic monitoring for the United States. It has three layers: a rule-based macro screen, a U.S. financial stress composite whose contributions add up exactly, and a machine-learning bank early-warning model whose every score is decomposed with TreeSHAP. All inputs are public, all outputs are downloadable, and none is a credit rating or regulatory determination.</p>
        </div>
        <div className="governance-status">
          <BadgeCheck size={22} />
          <div><strong>Public-source mode</strong><span>Classification-neutral · auditable</span></div>
        </div>
      </div>

      <div className="methodology-grid">
        <article className="panel methodology-card">
          <div className="methodology-icon"><Database size={18} /></div>
          <p className="eyebrow">1 · DATA LINEAGE</p>
          <h3>Public observations</h3>
          <p>Bank reports and failures come from the FDIC BankFind Suite; U.S. stress and labor series from the Federal Reserve and BLS via FRED; international macro values from World Bank Open Data; FX from Frankfurter / ECB.</p>
          <ul>
            <li>Weekly automated rebuild from the original public sources</li>
            <li>Reporting periods preserved without synthetic backfill</li>
            <li>Country and region aggregates clearly distinguished</li>
          </ul>
        </article>

        <article className="panel methodology-card">
          <div className="methodology-icon"><Scale size={18} /></div>
          <p className="eyebrow">2 · SCREENING METHOD</p>
          <h3>Weighted public indicators</h3>
          <p>Available indicators are normalized to a 0–10 risk scale. Available weights are renormalized, so missing observations do not receive an artificial value.</p>
          <div className="formula-block">Score = Sum(normalized risk × weight) / Sum(available weight)</div>
        </article>

        <article className="panel methodology-card">
          <div className="methodology-icon"><FileCheck2 size={18} /></div>
          <p className="eyebrow">3 · BANK MODEL</p>
          <h3>Learned, validated, explained</h3>
          <p>Gradient-boosted trees learn which combinations of Call Report ratios preceded FDIC-insured bank failures. Performance is measured out-of-time against a simple two-ratio baseline, and each score is split into exact TreeSHAP contributions.</p>
          <ul>
            <li>Label: failure within 12 months of the report date</li>
            <li>Evaluation model trained to 2020, tested on later reports including 2023</li>
            <li>Policy scenario forecasting is not yet implemented</li>
          </ul>
        </article>

        <article className="panel methodology-card">
          <div className="methodology-icon"><ShieldCheck size={18} /></div>
          <p className="eyebrow">4 · RESPONSIBLE USE</p>
          <h3>Human-led interpretation</h3>
          <p>Use ATLAS to frame review questions, compare jurisdictions and organize evidence. Institution-specific exposures, policy limits and legal requirements require domain expertise.</p>
          <div className="responsibility-note"><AlertTriangle size={15} /> Bank scores use public quarterly reports only and miss supervisory information, deposit flows and market signals. Use them to prioritize questions, not to judge a bank's safety.</div>
        </article>
      </div>

      <section className="panel data-dictionary">
        <div className="panel-heading">
          <div><p className="eyebrow">DATA DICTIONARY</p><h2>Variables and sources</h2></div>
          <button className="button button-outline" onClick={downloadMethodology} type="button"><Download size={14} /> Download methodology PDF</button>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>VARIABLE</th><th>SOURCE</th><th>FREQUENCY</th><th>UNIT</th><th>SERIES CODE</th><th>SCREENING WEIGHT</th></tr></thead>
            <tbody>
              {indicators.map((indicator) => (
                <tr key={indicator.key}>
                  <td><strong>{indicator.name}</strong><small>{indicator.description}</small></td>
                  <td>World Bank</td>
                  <td>Annual</td>
                  <td>{indicator.unit}</td>
                  <td>{indicator.code}</td>
                  <td>{indicator.weight ? `${(indicator.weight * 100).toFixed(0)}%` : 'Context only'}</td>
                </tr>
              ))}
              <tr><td><strong>FX reference rates</strong><small>USD-based currency reference rates</small></td><td>Frankfurter / ECB</td><td>Daily</td><td>Currency per USD</td><td>Not applicable</td><td>Not scored</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel model-status-panel">
        <div className="panel-heading">
          <div><p className="eyebrow">MODEL DOCUMENTATION</p><h2>Current validation status</h2></div>
          <span className="source-pill"><span className="status-dot" /> Out-of-time validated</span>
        </div>
        <p>The bank early-warning model is trained on FDIC quarterly reports and the FDIC failed-bank list. An evaluation copy is trained only on reports through 2020 and scored on later reports it never saw; its ROC AUC, average precision, share of failures ranked in the top 5% and named case studies are shown on the <a href="#banks">Bank early warning</a> page and published in <code>bank_model.json</code>. The production copy is retrained each week on every report whose 12-month outcome is known. The macro screen remains a rule-based index whose contributions are weights, not SHAP values.</p>
        <p>Federal Reserve <a href="https://www.federalreserve.gov/supervisionreg/srletters/sr1107.htm" rel="noreferrer" target="_blank">SR 11-7</a> guides the documentation, outcomes analysis and monitoring practices used here; the project has not been independently validated and does not claim compliance. See <code>MODEL_CARD.md</code> in the source repository for intended use and limitations.</p>
      </section>

      <section className="panel assurance-panel">
        <div className="panel-heading">
          <div><p className="eyebrow">CURRENT SESSION ASSURANCE</p><h2>Data-quality disclosure</h2></div>
          <span className="source-pill"><span className="status-dot" /> {coverageRate}% coverage</span>
        </div>
        <div className="assurance-grid">
          <div><span>Geographic scope</span><strong>{geography}</strong></div>
          <div><span>Indicator coverage</span><strong>{coverage} of {indicatorCount}</strong></div>
          <div><span>Last retrieved</span><strong>{lastRefreshed?.toLocaleString() || 'Not available'}</strong></div>
          <div><span>Validation status</span><strong>{coverageRate >= 70 ? 'Moderate to strong' : 'Limited'}</strong></div>
        </div>
      </section>
    </section>
  );
}

export default Methodology;
