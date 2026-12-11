# ATLAS: Explainable AI for Systemic Financial Risk

ATLAS is an open, explainable early-warning application for U.S. financial
stability, developed by **Dr. Sampson Atuahene**. It combines public data from
the FDIC, the Federal Reserve System, the Bureau of Labor Statistics and the
World Bank with machine-learning models whose every output can be traced to
its inputs.

| Project information | |
| --- | --- |
| Status | Version 2.0.0 · data rebuilt weekly |
| Live application | [sampson1atuahene.github.io/…](https://sampson1atuahene.github.io/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/) |
| Data | FDIC BankFind Suite, FRED (Federal Reserve, BLS), World Bank, Frankfurter / ECB |
| Models | U.S. financial stress composite; XGBoost bank early-warning model with TreeSHAP |
| Documentation | [Model card](./MODEL_CARD.md) · [Citation](./CITATION.cff) · [Changelog](./CHANGELOG.md) |
| License | MIT |

## What ATLAS does

**U.S. financial stress monitor** (`#stress`). Eight public indicators —
St. Louis Fed and Chicago Fed stress/conditions indexes, the Treasury yield
curve, bank lending standards, loan and commercial real-estate delinquency,
unemployment change and inflation distance from target — are standardized and
averaged. Because the composite is a simple average, each indicator's
contribution adds up exactly to the headline number, and the page explains the
reading in plain language.

**Bank early-warning model** (`#banks`). A gradient-boosted tree model
(XGBoost) scores every FDIC-insured bank on its probability of failing within
12 months, using 16 Call Report ratios: capital, asset quality, earnings,
uninsured deposits, unrealized securities losses, brokered and wholesale
funding, commercial real-estate concentration and growth. Each score is
decomposed into exact per-factor TreeSHAP contributions. An evaluation model
trained only on reports through 2020 is tested on later reports, including the
2023 regional bank failures, and compared with a two-ratio logistic baseline.
Metrics and case studies are recomputed and published on every build.

**State view** (`#states`). A tile map and ranked table of bank concentration,
model scores, unemployment and failure history for the 50 states and D.C.

**Open data & citation** (`#data`). Every number shown is downloadable as JSON
or CSV at a stable URL, with code examples and a citation.

**Macro screen** (`#overview`) and **Policy & market context** (`#analysis`).
World Bank indicators for the United States or any other country, a
transparent weighted screening index, FX reference rates, Excel and PDF
exports. The macro screen's contributions are rule-based weights, not SHAP
values.

## Data pipeline

`pipeline/` contains the Python code that builds the files in `public/data/`:

| File | Role |
| --- | --- |
| `sources.py` | Downloads FDIC financial reports and failures, and FRED series |
| `stress.py` | Builds the stress composite and its exact attribution |
| `bank_model.py` | Features, labels, out-of-time evaluation, training, TreeSHAP |
| `build_data.py` | Runs everything and writes JSON/CSV (`--synthetic` for offline tests) |
| `test_pipeline.py` | Unit and end-to-end tests |

```bash
pip install -r pipeline/requirements.txt
python -m unittest pipeline/test_pipeline.py
python pipeline/build_data.py --out public/data
```

The GitHub Actions workflow runs the pipeline on every push and every Monday,
then builds and deploys the site. If a source is temporarily unavailable, the
previously published file for that section is kept.

World Bank and Frankfurter requests are made directly by the browser. The
economic data feeds do not depend on a private API key or application server.
The optional research assistant uses a Cloudflare Worker to keep Tavily and
OpenAI API keys out of the browser. The assistant is unavailable until the
Worker is deployed and its public URL is configured. Do not send sensitive
information to the assistant: submitted questions are sent to Tavily and
OpenAI for search and summarization. Data requests are refreshed when the app
loads, on the user's refresh action, and periodically while it is open.

The Worker also provides a demo-only portfolio API backed by Cloudflare D1.
Its seeded exposures are synthetic examples, not institution or customer data.
The API is public and has no user accounts or tenant isolation; do not upload
real or confidential data. Demo analysis thresholds are supplied per request,
and the shared audit feed stores only those rules and alert counts.

## Pages and user interface

### Risk overview

The overview combines the selected geography's indicator coverage, weighted
screening signal, data sources, banking/macro indicator table, historical
series, and an explanation of the largest weighted contributions. The table
puts banking measures first: nonperforming loans, capital to assets, private
credit, and lending rates.

The overview chart plots annual GDP growth, inflation, and bank NPL
observations. The latest-value cards and indicator table also include lending
rates, capital, private credit, reserves, public debt, unemployment, and the
current account.

The optional state/province field is only a display context: it does not filter
or produce state-level observations. The underlying World Bank series remain
for the selected country or region.

The screening signal is a descriptive heuristic. It is not a probability of
crisis, a bank solvency assessment, a credit rating, a forecast, or an
investment recommendation.

### Time analysis

Monthly, weekly, and daily horizons display a historical USD FX reference-rate
series fetched from Frankfurter / ECB. Monthly and weekly points use the last
available business-day rate in each calendar month or week; daily points retain
the reported business-day observations. The view requests the most recent 365
days, omits non-business days, and does not interpolate, average, or simulate
rates. A currency selector changes the series shown in the chart. The daily
view also includes the current latest-reference snapshot.

The separate macroeconomic chart shows annual World Bank series; it does not
convert them into monthly observations. The interface provides monthly, weekly,
and daily FX reference horizons; it does not provide hourly or per-minute
market streams. Daily observations are not downsampled into intraday data.

### Research agenda and figure explanations

The Research agenda page connects systemic-risk early warning, macroeconomic
policy evaluation, and economic-security vulnerability monitoring to the
current prototype, while labeling proposed work that is not yet implemented.
Use the information buttons on summary figures and charts, or select a chart
point, to open an explanation of the metric, period, and limitations.

### Project walkthrough

The Project walkthrough provides a short guided walkthrough, current source status,
and a suggested description that distinguishes implemented capabilities from
future research. It is designed to help present the prototype accurately; it
does not create sample or simulated observations.

### Methodology

The Methodology page describes the data sources, scoring rules, limitations,
and current validation status. Its data dictionary lists variable names,
units, World Bank indicator codes, frequencies, and whether a variable enters
the screening score. Use **Download methodology PDF** for a dated copy of this
documentation.

### About

The About page provides author information and contact details, a feedback /
request-access email link, the Version 1.0.0 citation, and project
changelog link. Paper links, release date, and the MIT open-source license
remain pending confirmation.

## Data dictionary

World Bank values are country or regional aggregate observations. The app
requests observations for the years 2010–2026, keeps non-null numeric values,
and uses the most recent available observation for each indicator. Different
series can have different latest reporting years. The table displays each
observation's period; the app does not align series to a common reporting
period or fill missing years.

| Display name | World Bank series | Unit | Score transform (bounded 0–10) | Weight |
| --- | --- | --- | --- | ---: |
| Bank NPLs | `FB.AST.NPER.ZS` | % of gross loans | `clamp(value)` | 20% |
| Capital to assets | `FB.BNK.CAPA.ZS` | % of total assets | Context only; not scored | — |
| Private credit | `FS.AST.PRVT.GD.ZS` | % of GDP | Context only; not scored | — |
| Lending rate | `FR.INR.LEND` | % | Context only; not scored | — |
| GDP growth | `NY.GDP.MKTP.KD.ZG` | % annual real growth | `clamp((2 - value) × 1.5)` | 19% |
| Inflation | `FP.CPI.TOTL.ZG` | % annual change | `clamp(abs(value))` | 16% |
| Unemployment | `SL.UEM.TOTL.ZS` | % of labor force | `clamp((value / 15) × 10)` | 10% |
| Current account | `BN.CAB.XOKA.GD.ZS` | % of GDP | `clamp(max(0, -value))` | 10% |
| FX reserves | `FI.RES.TOTL.CD` | Current USD | Context only; not scored | — |
| Public debt | `GC.DOD.TOTL.GD.ZS` | % of GDP | `clamp((value / 120) × 10)` | 15% |

`clamp(x)` limits a value to the interval from 0 to 10. Only indicators with a
latest observation, a scoring transform, and a weight enter the index. When a
scored observation is missing, its weight is excluded and the remaining
available weights are renormalized:

```text
screening score = sum(risk score × configured weight) / sum(available weights)
```

The indicator weights sum to 100% when all seven scored observations are
available. Context-only measures are still displayed, but do not influence
the index. This screening formula and its weights are heuristic choices; they
have not been estimated or validated against a bank stress outcome.

The dashboard's indicator-coverage count includes all configured indicators
with a latest observation, including context-only measures. Its display label
uses simple coverage thresholds (at least 8 available = “Strong”, at least 6 =
“Moderate”, otherwise “Limited”). These labels represent data coverage only,
not model confidence, calibration, or predictive performance.

### FX reference data

The app requests rates from Frankfurter's v2 rates endpoint using USD as the
base currency. It displays EUR, GBP, JPY, CHF, CAD, AUD, CNY, INR, BRL, and ZAR
per USD. Frankfurter provides reference rates based on European Central Bank
data. They are indicative rates, not transaction prices, and this prototype
does not store an FX history.

### Source links

- [World Bank Indicators API](https://api.worldbank.org/) — country and
  aggregate series are requested using the codes in the data dictionary.
- [Frankfurter API](https://api.frankfurter.dev/) — FX reference-rate endpoint.
- [European Central Bank](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) —
  reference-rate background and publication context.

## What is not implemented

The following are planned research work, not existing capabilities:

- Quarterly FFIEC Call Report ingestion for individual U.S. banks.
- FDIC failed-bank outcomes, deposit-outflow stress labels, or a bank lookup.
- Logistic regression, gradient-boosted models, time-aware validation, or
  bank-specific risk scores.
- A Silicon Valley Bank, Signature Bank, or First Republic Bank early-warning
  back-test.
- SHAP attribution, explanation-stability testing, AUC, lead-time, or
  false-alert evaluation.
- FRED / ALFRED data, VAR or calibrated machine-learning macroeconomic
  forecasts, uncertainty bands, or Federal Reserve benchmark-based policy
  scenarios.
- Research-paper links, DOI archival record, confirmed collaborators, or
  third-party visitor analytics.

The earlier fixed scenario adjustments were removed rather than presented as
empirically grounded stress scenarios. In the Methodology page, the validation
status and future work are stated explicitly. A “confidence” or coverage
indicator in the dashboard describes **data availability only**, not
statistical confidence or model performance.

## Responsible use and limitations

- The prototype is for exploration and research discussion only.
- National or regional values must not be interpreted as the condition of a
  particular bank, borrower, portfolio, or financial institution.
- World Bank data are generally annual, can be revised, and may lag current
  conditions. Source periods can differ across indicators.
- The displayed transformations and heuristic weights are transparent but
  are not calibrated, back-tested, or independently validated.
- Missing values are not imputed. Low coverage should constrain interpretation.
- FX values are reference rates, not executable or real-time market quotes.
- The dashboard has no user accounts. The optional research assistant sends
  questions to third-party search and AI services; do not enter sensitive,
  personal, confidential, or classified information.
- Model-risk references, including Federal Reserve SR 11-7, are included as
  governance context; this prototype does not claim SR 11-7 compliance.

## Run locally

### Requirements

- Node.js 18 or later
- npm
- Network access to the World Bank and Frankfurter APIs to load live data

### Install and start

```bash
git clone https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard.git
cd Explainable-AI-for-National-Security-Economic-Risk-Dashboard
npm ci
npm start
```

### Run the demo backend locally

The backend runs in the Cloudflare Worker; its D1 database is separate from
the React development server. Install Wrangler, create a D1 database, replace
the all-zero `database_id` in `wrangler.toml` with its ID, then apply the
seed migration and start the Worker:

```bash
npm install --save-dev wrangler
npx wrangler d1 create atlas-demo
npx wrangler d1 migrations apply atlas-demo --local
npx wrangler dev
```

The demo API endpoints are:

- `GET /api/demo/portfolio` — synthetic exposure examples and default thresholds.
- `POST /api/demo/analyze` — evaluate thresholds; send JSON such as
  `{"thresholds":[{"metric":"riskScore","minimum":70}]}`.
- `GET /api/demo/audit` — latest 20 shared demo analyses.

Only `riskScore` (0-100) and `exposureUsd` (0-2,000,000,000) thresholds are
accepted. Analysis is rate-limited and audit history is capped at 500 entries.
These endpoints demonstrate backend behavior; authentication, tenant isolation,
and confidential-data handling are intentionally not implemented.

The React development server opens the application at
[http://localhost:3000](http://localhost:3000). No `.env` file or API key is
required for the currently implemented public-data feeds.

### Test and build

Run the complete test suite:

```bash
npm test -- --watchAll=false
```

Run only the World Bank fetch utility tests:

```bash
npm test -- --watchAll=false src/utils/worldBank.test.js
```

Create an optimized static production build:

```bash
npm run build
```

The generated site is written to `build/`. The build uses relative asset URLs,
which supports project-site paths such as GitHub Pages. Serve the contents of
`build/` with any static-file host; data requests still go from the visitor's
browser to the public provider APIs.

## Deployment

The GitHub Actions workflow at `.github/workflows/pages.yml` runs on pushes to
`main`, every Monday, and on manual dispatch. It runs the Python pipeline and
its tests, runs the app tests, builds the React app, and deploys `build/` to
GitHub Pages. In **Settings → Pages**, the source should be **GitHub Actions**.

- [Open the deployed app](https://sampson1atuahene.github.io/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/)
- [View deployment workflow runs](https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/actions/workflows/pages.yml)

After changing repository settings or its name, verify the Pages URL in the
repository's **Settings → Pages** and update these links if GitHub does not
redirect the old project URL.

## Project structure

```text
public/
  index.html                Browser metadata and React mount template
src/
  App.js                    Dashboard, API loading, scoring, and exports
  components/
    About.js                Author, research basis, citation, and project status
    Demonstration.js        Guided walkthrough and source-status checklist
    FigureExplanation.js    Accessible figure explanations and dialogs
    Methodology.js          Methodology, data dictionary, and PDF download
    ResearchAgenda.js       Research program and implementation status
    TimeAnalysis.js         Reporting-horizon availability and annual charts
  pages/
    StressMonitor.js        U.S. financial stress composite and attribution
    BankWarning.js          Bank early-warning scores, TreeSHAP factors, backtest
    StateView.js            State tile map and table
    DataAccess.js           Downloads, API examples, citation
  config/
    geography.js            World Bank regions and country filtering
  utils/
    fxHistory.js            Frankfurter v2 latest and historical FX helpers
    worldBank.js            World Bank fetch helper
    worldBank.test.js       Direct-fetch behavior tests
    explain.js              Contribution analysis for the macro screen
    useAtlasData.js         Loads the pipeline's published data files
pipeline/                   Python data pipeline and models (see above)
.github/workflows/
  pages.yml                 Weekly data build, tests and GitHub Pages deployment
CHANGELOG.md                Release notes
README.md                   Project overview and usage documentation
```

## Author and contact

**Dr. Sampson Atuahene** · Founder · Mercyhurst University

[samxin8@gmail.com](mailto:samxin8@gmail.com)

Dr. Sampson Agyapong Atuahene researches explainable artificial intelligence
and quantitative methods for detecting systemic financial risk and evaluating
macroeconomic policy. He holds a Ph.D. in Management Science and Engineering
from Jiangsu University. Before his academic career, he worked as a bank branch
manager, shaping his focus on risk tools that analysts and supervisors can
trace back to the evidence.

For feedback or an access request, email
[samxin8@gmail.com](mailto:samxin8@gmail.com?subject=ATLAS%20feedback%20or%20request%20access).
The link opens the user's email client; it is not a hosted form and does not
send usage analytics.

No collaborators are listed unless permission to identify them has been confirmed.

## Version, citation, and license

**Version 2.0.0.** The release citation is:

> Atuahene, S. A. (2026). *ATLAS: Explainable AI for U.S. Economic Resilience*
> (Version 2.0.0) [Computer software]. GitHub.
> https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard

Released under the MIT License.

See [CHANGELOG.md](./CHANGELOG.md) for the release notes.

### Version record

| Version | Released | Commit | View | Source |
| --- | --- | --- | --- | --- |
| 2.0.0 | December 11, 2026 | tag `v2.0.0` (8f01dfe) | [Live application](https://sampson1atuahene.github.io/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/) | [Release](https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/releases/tag/v2.0.0) |
| 1.1.0 | December 10, 2026 | tag `v1.1.0` (d146999) | [Archived copy](https://sampson1atuahene.github.io/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/v1.1/) | [Release](https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/releases/tag/v1.1.0) |
| 1.0.0 | April 13, 2026 | tag `v1.0.0` (f7588ba) | Source code only (does not compile as committed) | [Release](https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/releases/tag/v1.0.0) |

Dates are commit dates; GitHub shows the date each release page was created.
Version 2.0.0 has a frozen copy of the data published on its release date
attached as a zip file, because the live data is rebuilt weekly. Version 1.1.0
is rebuilt from its tag and served unchanged at `/v1.1/`.
