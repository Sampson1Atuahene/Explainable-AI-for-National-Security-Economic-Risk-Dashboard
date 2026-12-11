# Model card: ATLAS bank early-warning model

## Summary

| | |
| --- | --- |
| Task | Estimate the probability that an FDIC-insured bank fails within 12 months of a quarterly report date |
| Algorithm | Gradient-boosted decision trees (XGBoost, 350 trees, depth 4, learning rate 0.05) |
| Explanations | Exact TreeSHAP values (XGBoost `pred_contribs`), in log-odds, for every bank and factor |
| Inputs | 16 ratios computed from public FDIC Call Report data |
| Outcome data | FDIC failed-bank list (resolution type "FAILURE"; assistance transactions excluded) |
| Refresh | Weekly, by GitHub Actions; metrics in `public/data/bank_model.json` |
| Code | `pipeline/bank_model.py`, tests in `pipeline/test_pipeline.py` |

## Scope

Banks with less than $250 billion in total assets. Larger banks are listed as
not scored: the data hold almost no failures of comparable size (one, in 2008),
and these banks are assessed in the Federal Reserve's supervisory stress tests.

## Intended use

Research and public analysis of where financial fragility is building in the
U.S. banking system: ranking banks for further questions, studying which
balance-sheet patterns preceded past failures, and comparing states.

## Not intended for

Judging whether any particular bank is safe, making deposit or investment
decisions, or replacing supervisory ratings (CAMELS), credit ratings or
regulatory determinations. Scores use public quarterly data only and cannot
see supervisory findings, intra-quarter deposit flows, management quality or
market signals.

## Features

Equity to assets; tier 1 leverage ratio; total risk-based capital ratio;
noncurrent loans; net charge-offs; return on assets; net interest margin;
uninsured deposit share; unrealized gains/losses on securities relative to
equity (available-for-sale and held-to-maturity); securities to assets; cash to
assets; brokered deposit share; Federal Home Loan Bank advances to assets;
commercial real-estate loans to equity; loans to deposits; one-year asset
growth. Ratios are winsorized at the 0.2nd and 99.8th percentiles. Missing
values are handled natively by XGBoost.

Bank size is deliberately excluded. Few very large banks have failed, so a size
input led the model to flag the largest U.S. banks by extrapolation rather than
because of their balance sheets.

## Training and evaluation

- **Label:** 1 if the bank fails between 1 and 365 days after the report date.
- **Evaluation model:** trained on reports from 2006 through December 2020,
  tested on reports from December 2021 to the latest report whose 12-month
  outcome is known. The gap year prevents outcome leakage between periods.
- **Baseline:** logistic regression on equity-to-assets and noncurrent loans.
- **Metrics:** ROC AUC, average precision (more informative with rare
  failures), share of failing bank-quarters ranked in the top 5% and 10% of
  their quarter, and named case studies of failed banks.
- **Production model:** retrained on all reports with a known 12-month outcome
  and applied to the latest quarter.

The current values are shown on the application's Bank early warning page and
in `bank_model.json`; they are recomputed on every build, so they are not
copied here.

## Limitations and risks

- Bank failures are rare and cluster in crises (2008–2012, 2023), so metrics on
  recent years rest on few events and have wide uncertainty.
- Fast deposit runs (as in March 2023) can happen between quarterly reports.
- TreeSHAP values explain the model, not causes of failure.
- A high score is a statistical flag, not evidence of distress. Scores are shown
  as within-quarter percentiles to avoid over-reading small probabilities.

## Governance

Documentation, outcomes analysis and monitoring follow the practices described
in Federal Reserve SR 11-7. The model has not been independently validated.

Author: Dr. Sampson Atuahene.
