# Changelog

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

## 1.0.0 — December 10, 2026

This initial version is a public-source macro-financial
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
