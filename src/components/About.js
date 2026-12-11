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
          <p className="about-bio">His research focuses on developing and applying explainable AI methods alongside advanced machine-learning models to detect systemic financial risks, evaluate macroeconomic policy impacts, and strengthen transparent, data-driven decision-making for financial stability and economic resilience in the United States.</p>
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
            <li>Atuahene, S. A., Yusheng, K., Bentum-Micah, G., &amp; Aboagye, A. K. (2021). Impact of capital adequacy on banks' performance: Considering the Basel international regulatory framework for banks. <em>Etikonomi</em>, 20(1), 45–54. <a href="https://doi.org/10.15408/etk.v20i1.15590" rel="noreferrer" target="_blank">https://doi.org/10.15408/etk.v20i1.15590</a></li>
            <li>Li, K., Kong, Y., Atuahene, S. A., Bentum-Micah, G., &amp; Agyapong, M. K. (2020). Corporate governance and banking stability: The case of universal banks in Ghana. <em>International Journal of Economics &amp; Business Administration</em>, 8(Special Issue 1), 325–352. <a href="https://doi.org/10.35808/ijeba/559" rel="noreferrer" target="_blank">https://doi.org/10.35808/ijeba/559</a></li>
            <li>Atuahene, S. A., &amp; Xusheng, Q. (2024). A multidimensional analysis of corporate governance mechanisms and their impact on sustainable economic development: A case study of Ghana's financial sector. <em>Heliyon</em>, 10(3), e24673. <a href="https://doi.org/10.1016/j.heliyon.2024.e24673" rel="noreferrer" target="_blank">https://doi.org/10.1016/j.heliyon.2024.e24673</a></li>
            <li>Atuahene, S. A., Yusheng, K., Bentum-Micah, G., Garti, E., &amp; Baah, A. (2020). Military expenditure and economic growth in China. <em>International Journal of Finance, Insurance and Risk Management</em>, 10(2), 3–16. <a href="https://doi.org/10.35808/ijfirm/211" rel="noreferrer" target="_blank">https://doi.org/10.35808/ijfirm/211</a></li>
            <li>Atuahene, S. A., &amp; Sheng, Q. X. (2023). Powering Ghana's future: Unraveling the dynamics of electricity generation and the path to sustainable energy. <em>Environmental Sciences Europe</em>, 35, Article 25. <a href="https://doi.org/10.1186/s12302-023-00732-5" rel="noreferrer" target="_blank">https://doi.org/10.1186/s12302-023-00732-5</a></li>
          </ul>
        </article>

        <article className="panel about-card">
          <div className="methodology-icon"><Code2 size={18} /></div>
          <p className="eyebrow">VERSION &amp; CITATION</p>
          <h3>Version 2.0.0</h3>
          <p>ATLAS is a public research prototype.</p>
          <blockquote>Atuahene, S. A. (2026). <em>ATLAS: Explainable AI for U.S. Economic Resilience</em> (Version 2.0.0) [Computer software]. GitHub. <a href={REPOSITORY_URL} rel="noreferrer" target="_blank">{REPOSITORY_URL}</a></blockquote>
          <p><a href={REPOSITORY_URL} rel="noreferrer" target="_blank">View source code on GitHub</a></p>
          <p><a href={CHANGELOG_URL} rel="noreferrer" target="_blank">View project changelog</a></p>
          <p><a href={`${REPOSITORY_URL}/releases`} rel="noreferrer" target="_blank">View all released versions</a> · <a href="./v1.1/" rel="noreferrer" target="_blank">Open archived version 1.1.0</a></p>
          <p>Released under the MIT License.</p>
        </article>
      </div>

      <article className="panel about-card">
        <p className="eyebrow">CHANGELOG</p>
        <h3>Version 2.0.0</h3>
        <p>Research dashboard for explainable systemic-risk analysis and macroeconomic policy context. It includes a U.S. financial stress monitor, an explainable bank early-warning model validated out-of-time, a state view and open data downloads.</p>
      </article>
    </section>
  );
}

export default About;
