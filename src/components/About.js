import React from 'react';
import { BookOpen, Code2, Mail, UserRound } from 'lucide-react';

const REPOSITORY_URL = 'https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard';
const CHANGELOG_URL = `${REPOSITORY_URL}/blob/main/CHANGELOG.md`;

function About() {
  return (
    <section className="about-page" aria-label="About this project">
      <article className="panel about-profile">
        <div className="about-avatar"><UserRound size={22} /></div>
        <div>
          <p className="eyebrow">PROJECT AUTHOR</p>
          <h2>Dr. Sampson Atuahene</h2>
          <p className="about-role">Researcher in management science, explainable AI, and financial stability</p>
          <p className="about-bio">Dr. Sampson Agyapong Atuahene holds a Ph.D. in Management Science and Engineering from Jiangsu University. His research experience spans quantitative econometric modeling, time-series and longitudinal analysis, corporate governance, banking stability, macroeconomic systems, and healthcare service research. His work as a bank branch manager informs his interest in decision-support tools whose signals can be traced to evidence and interpreted by people.</p>
          <p className="about-bio">His proposed U.S. research endeavor is to develop and apply explainable AI methods alongside advanced machine-learning models to detect systemic financial risks, evaluate macroeconomic policy impacts, and strengthen transparent, data-driven decision-making for financial stability and economic resilience.</p>
          <div className="about-contact-links">
            <a className="about-contact" href="mailto:samxin8@gmail.com"><Mail size={15} /> samxin8@gmail.com</a>
            <a className="about-contact" href="mailto:samxin8@gmail.com?subject=ATLAS%20feedback%20or%20request%20access">Feedback / request access</a>
          </div>
        </div>
      </article>

      <div className="content-grid about-grid">
        <article className="panel about-card">
          <div className="methodology-icon"><BookOpen size={18} /></div>
          <p className="eyebrow">RESEARCH BASIS</p>
          <h3>Related work</h3>
          <p>ATLAS organizes the research program around three connected areas: interpretable early-warning research for systemic financial stress; evidence-based evaluation of macroeconomic policy impacts; and exploratory monitoring of financial-network and supply-chain vulnerabilities.</p>
          <p>Dr. Atuahene’s prior work in banking governance, capital adequacy, macroeconomic time series, and quantitative organizational analysis provides the methodological foundation. The <a href="#research">Research agenda</a> explains which capabilities are demonstrated and which remain future research.</p>
          <ul className="about-research-list">
            <li><strong>Banking stability:</strong> corporate governance, banking stability, and capital adequacy research.</li>
            <li><strong>Macroeconomic systems:</strong> time-series analysis of military expenditure and economic growth.</li>
            <li><strong>Applied decision analysis:</strong> quantitative work across energy, healthcare service quality, and organizational performance.</li>
          </ul>
        </article>

        <article className="panel about-card">
          <div className="methodology-icon"><Code2 size={18} /></div>
          <p className="eyebrow">VERSION &amp; CITATION</p>
          <h3>Version 1.0.0 · pre-release</h3>
          <p>ATLAS is a public research prototype. Confirm the release date and archive a DOI before using a formal versioned citation:</p>
          <blockquote>Atuahene, S. (n.d.). <em>ATLAS: Explainable AI for U.S. Economic Resilience</em> (pre-release). GitHub. DOI pending.</blockquote>
          <p><a href={REPOSITORY_URL} rel="noreferrer" target="_blank">View source code on GitHub</a></p>
          <p><a href={CHANGELOG_URL} rel="noreferrer" target="_blank">View project changelog</a></p>
          <p>No open-source license has been selected yet. Reuse permissions are therefore not granted by this page.</p>
        </article>
      </div>

      <article className="panel about-card">
        <p className="eyebrow">CHANGELOG</p>
        <h3>Version 1.0.0 · pre-release</h3>
        <p>Research dashboard for explainable systemic-risk analysis, macroeconomic policy context, and experimental public-data trend projections. Public release date is pending; this build is not a validated U.S. bank early-warning model.</p>
      </article>
    </section>
  );
}

export default About;
