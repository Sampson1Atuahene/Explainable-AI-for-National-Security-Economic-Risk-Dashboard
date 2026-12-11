# Changelog

## Unreleased (live on the site since December 11, 2026)

- Add FISI, a question-and-answer assistant on every page ("Ask FISI").
  FISI answers in the browser from the same published JSON files the app
  shows (stress composite, bank scores and TreeSHAP factors, states, bank
  failures, model validation), cites the source and date of every answer,
  and says so when a question is outside that data. It uses no external AI
  service or API key.
- FISI answers questions outside the ATLAS data with a short Wikipedia
  summary, in a box labelled "From Wikipedia · not ATLAS data" with a link to
  the article and the CC BY-SA 4.0 licence.

## 2.0.0 — December 11, 2026

- Add the U.S. financial stress monitor: eight Federal Reserve and BLS series,
  standardized and averaged, with exact per-indicator attribution and a
  plain-language explanation.
- Add the bank early-warning model: XGBoost on 16 FDIC Call Report ratios,
  TreeSHAP explanations for every insured bank, out-of-time validation against
  a logistic baseline, and backtest case studies.
- Add the state view (tile map and table) and the Open data & citation page
  with JSON/CSV downloads.
- Add the Python data pipeline with tests and a weekly automated rebuild.
- Add MODEL_CARD.md and CITATION.cff; update Methodology and Research agenda.
- Fix the GitHub Pages base path and load export libraries on demand.

## 1.1.0 — December 10, 2026

Numbered 1.1.0 on December 11, 2026; the code itself (package.json and About
page) still shows 1.0.0. This version is a public-source macro-financial
screening prototype, not a validated U.S. bank early-warning model.

- Use direct browser requests for World Bank and Frankfurter public APIs.
- Default the risk overview to the United States and prioritize banking
  indicators in the monitor.
- Remove the unsupported AI analyst chat and fixed, unbenchmarked scenario
  adjustments.
- Add project authorship, a data dictionary, methodology documentation, and
  explicit model-status disclosures.
- Add author, date, and method to the downloadable risk brief.

The FDIC/FFIEC bank model, 2023 back-test, FRED/ALFRED policy forecasts, SHAP
analysis, DOI, and open-source license are not included in this release.

## 1.0.0 — April 13, 2026

First version of the application (commit f7588ba, April 13, 2026, 00:40 UTC;
package.json version 1.0.0): React dashboard source (src/App.js), API and
security configuration, stylesheet, HTML entry point and dependency manifest.
As committed, the source does not compile: several chart components and one
state setter it uses are not imported or defined. The first deployable build
is version 1.1.0.
