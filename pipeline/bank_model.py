"""Explainable bank-failure early-warning model.

Data: FDIC quarterly bank financial reports (Call Reports) and the FDIC list of
failed banks. Label: the bank fails within 12 months after the report date.

Model: gradient-boosted trees (XGBoost). Every prediction is decomposed with
exact TreeSHAP values (XGBoost pred_contribs), so each bank's score can be
traced to the financial ratios that raised or lowered it.

Validation is out-of-time: the evaluation model is trained only on reports up
to TRAIN_END and tested on later reports, including the 2023 failures of large
regional banks. The published scores come from a final model retrained on all
reports whose 12-month outcome is already known.
"""
import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score

HORIZON_DAYS = 365
# Model scope: banks under $250 billion in total assets (FDIC reports assets in
# thousands of dollars). Larger banks have almost no failure precedent in the data
# (one, in 2008) and are assessed in the Federal Reserve's supervisory stress tests.
SCOPE_MAX_ASSETS = 250_000_000
TRAIN_END = pd.Timestamp("2020-12-31")
TEST_START = pd.Timestamp("2021-12-31")

FEATURES = [
    ("equity_to_assets", "Equity to assets", "%", "Book equity as a share of total assets"),
    ("leverage_ratio", "Tier 1 leverage ratio", "%", "Regulatory tier 1 capital to average assets"),
    ("total_capital_ratio", "Total risk-based capital ratio", "%", "Total capital to risk-weighted assets"),
    ("noncurrent_loans", "Noncurrent loans", "% of loans", "Loans 90+ days past due or not accruing"),
    ("net_chargeoffs", "Net charge-offs", "% of loans", "Annualized net loan losses"),
    ("roa", "Return on assets", "%", "Annualized net income to average assets"),
    ("nim", "Net interest margin", "%", "Net interest income to earning assets"),
    ("uninsured_share", "Uninsured deposits", "% of deposits", "Estimated deposits above the insurance limit"),
    ("unrealized_securities", "Unrealized securities gain/loss", "% of equity", "Fair value minus cost of securities, relative to equity (negative = loss)"),
    ("securities_to_assets", "Securities", "% of assets", "Investment securities to total assets"),
    ("cash_to_assets", "Cash and balances due", "% of assets", "Liquid cash holdings"),
    ("brokered_share", "Brokered deposits", "% of deposits", "Deposits placed through brokers"),
    ("fhlb_to_assets", "FHLB advances", "% of assets", "Federal Home Loan Bank borrowing"),
    ("cre_to_equity", "Commercial real-estate loans", "% of equity", "Nonfarm nonresidential, multifamily and construction loans"),
    ("loans_to_deposits", "Loans to deposits", "%", "Net loans to total deposits"),
    ("asset_growth", "Asset growth, 1 year", "%", "Change in total assets over four quarters"),
]
# Bank size is deliberately not a model input: with few large failures in the
# sample, a size feature makes the model flag the largest banks by extrapolation
# rather than by balance-sheet condition. Size is still shown for context.
FEATURE_KEYS = [f[0] for f in FEATURES]
PARAMS = dict(n_estimators=350, max_depth=4, learning_rate=0.05, subsample=0.8, colsample_bytree=0.8,
              min_child_weight=5, reg_lambda=2.0, objective="binary:logistic", eval_metric="aucpr",
              tree_method="hist", random_state=7, n_jobs=2)


def _ratio(num, den, scale=100.0):
    with np.errstate(divide="ignore", invalid="ignore"):
        out = num / den * scale
    return out.replace([np.inf, -np.inf], np.nan)


def build_features(panel):
    """panel: one row per bank-quarter with FDIC fields; returns features + ids."""
    p = panel.copy()
    p["REPDTE"] = pd.to_datetime(p["REPDTE"].astype(str), format="%Y%m%d")
    num = [c for c in p.columns if c not in ("CERT", "REPDTE", "NAMEFULL", "STNAME", "ID")]
    p[num] = p[num].apply(pd.to_numeric, errors="coerce")
    p = p.sort_values(["CERT", "REPDTE"])
    lag = p.groupby("CERT")[["REPDTE", "ASSET"]].shift(4)
    valid_lag = (p["REPDTE"] - lag["REPDTE"]).dt.days.between(360, 370)
    f = pd.DataFrame({
        "CERT": p["CERT"].astype(int), "REPDTE": p["REPDTE"], "NAME": p.get("NAMEFULL"), "STATE": p.get("STNAME"),
        "ASSET": p["ASSET"],
        "equity_to_assets": _ratio(p["EQ"], p["ASSET"]),
        "leverage_ratio": p["RBC1AAJ"],
        "total_capital_ratio": p["RBCRWAJ"],
        "noncurrent_loans": _ratio(p["NCLNLS"], p["LNLSGR"]),
        "net_chargeoffs": p["NTLNLSR"],
        "roa": p["ROA"],
        "nim": p["NIMY"],
        "uninsured_share": _ratio(p["DEPUNINS"], p["DEP"]),
        "unrealized_securities": _ratio((p["SCHF"] - p["SCHA"]).fillna(0) + (p["SCAF"] - p["SCAA"]).fillna(0), p["EQ"]),
        "securities_to_assets": _ratio(p["SC"], p["ASSET"]),
        "cash_to_assets": _ratio(p["CHBAL"], p["ASSET"]),
        "brokered_share": _ratio(p["BRO"], p["DEP"]),
        "fhlb_to_assets": _ratio(p["OTHBFHLB"], p["ASSET"]),
        "cre_to_equity": _ratio(p[["LNRENRES", "LNREMULT", "LNRECONS"]].sum(axis=1, min_count=1), p["EQ"]),
        "loans_to_deposits": _ratio(p["LNLSNET"], p["DEP"]),
        "asset_growth": _ratio(p["ASSET"] - lag["ASSET"], lag["ASSET"]).where(valid_lag),
        "log_assets": np.log10((p["ASSET"] * 1000).clip(lower=1)),
    })
    # Winsorize ratios so a few reporting extremes do not dominate.
    for key in FEATURE_KEYS:
        if key == "log_assets":
            continue
        lo, hi = f[key].quantile([0.002, 0.998])
        f[key] = f[key].clip(lo, hi)
    return f.reset_index(drop=True)


def add_labels(features, failures):
    fails = failures[failures["RESTYPE"].fillna("FAILURE").str.upper() == "FAILURE"][["CERT", "FAILDATE"]].dropna()
    fails = fails.sort_values("FAILDATE").drop_duplicates("CERT", keep="last")
    merged = features.merge(fails, on="CERT", how="left")
    delta = (merged["FAILDATE"] - merged["REPDTE"]).dt.days
    merged["label"] = ((delta > 0) & (delta <= HORIZON_DAYS)).astype(int)
    return merged


def _fit(frame):
    y = frame["label"].values
    model = xgb.XGBClassifier(**PARAMS)
    model.fit(frame[FEATURE_KEYS], y)
    return model


def shap_values(model, X):
    booster = model.get_booster()
    contribs = booster.predict(xgb.DMatrix(X[FEATURE_KEYS]), pred_contribs=True)
    return contribs[:, :-1], contribs[:, -1]


def _percentile_within_quarter(frame, score_col):
    return frame.groupby("REPDTE")[score_col].rank(pct=True) * 100


def _drivers(shap_row, x_row, k=4):
    order = np.argsort(-np.abs(shap_row))[:k]
    out = []
    for i in order:
        val = x_row[FEATURE_KEYS[i]]
        out.append([int(i), round(float(shap_row[i]), 3), None if pd.isna(val) else round(float(val), 2)])
    return out


def evaluate(labeled, failures, as_of):
    """Out-of-time backtest. Returns metrics, case studies, and the eval model."""
    label_cutoff = as_of - pd.Timedelta(days=HORIZON_DAYS)
    train = labeled[labeled["REPDTE"] <= TRAIN_END]
    test = labeled[(labeled["REPDTE"] >= TEST_START) & (labeled["REPDTE"] <= label_cutoff)].copy()
    model = _fit(train)
    test["score"] = model.predict_proba(test[FEATURE_KEYS])[:, 1]
    test["pct"] = _percentile_within_quarter(test, "score")

    # Baseline: logistic regression on two classic supervisory ratios.
    base_cols = ["equity_to_assets", "noncurrent_loans"]
    btrain = train[base_cols].fillna(train[base_cols].median())
    btest = test[base_cols].fillna(train[base_cols].median())
    baseline = LogisticRegression(max_iter=1000).fit(btrain, train["label"])
    test["baseline"] = baseline.predict_proba(btest)[:, 1]

    pos = test["label"] == 1
    metrics = {
        "train_period": f"{train['REPDTE'].min():%Y-%m} to {train['REPDTE'].max():%Y-%m}",
        "test_period": f"{test['REPDTE'].min():%Y-%m} to {test['REPDTE'].max():%Y-%m}",
        "train_rows": int(len(train)), "train_failures": int(train["label"].sum()),
        "test_rows": int(len(test)), "test_failure_rows": int(pos.sum()),
        "test_failed_banks": int(test.loc[pos, "CERT"].nunique()),
    }
    if pos.sum() > 0 and (~pos).sum() > 0:
        metrics.update({
            "roc_auc": round(float(roc_auc_score(test["label"], test["score"])), 3),
            "average_precision": round(float(average_precision_score(test["label"], test["score"])), 3),
            "baseline_roc_auc": round(float(roc_auc_score(test["label"], test["baseline"])), 3),
            "baseline_average_precision": round(float(average_precision_score(test["label"], test["baseline"])), 3),
            "base_rate": round(float(pos.mean()), 5),
            "share_flagged_top_5pct": round(float((test.loc[pos, "pct"] >= 95).mean()), 3),
            "share_flagged_top_10pct": round(float((test.loc[pos, "pct"] >= 90).mean()), 3),
            "median_percentile_of_failed": round(float(test.loc[pos, "pct"].median()), 1),
        })

    # Case studies: last report before failure for failed banks in the test window.
    fail_info = failures.drop_duplicates("CERT").set_index("CERT")
    last_reports = test[pos].sort_values("REPDTE").groupby("CERT").tail(1)
    sv, _ = shap_values(model, last_reports) if len(last_reports) else (np.zeros((0, len(FEATURE_KEYS))), None)
    cases = []
    for (idx, row), srow in zip(last_reports.iterrows(), sv):
        info = fail_info.loc[row["CERT"]] if row["CERT"] in fail_info.index else {}
        cases.append({
            "cert": int(row["CERT"]), "name": str(info.get("NAME", row["NAME"])).title(),
            "city_state": str(info.get("CITYST", "")).title(),
            "fail_date": pd.Timestamp(info.get("FAILDATE")).strftime("%Y-%m-%d") if info is not None and pd.notna(info.get("FAILDATE")) else None,
            "assets_bn": round(float(row["ASSET"]) / 1e6, 2),
            "report_date": row["REPDTE"].strftime("%Y-%m-%d"),
            "score": round(float(row["score"]), 4), "percentile": round(float(row["pct"]), 1),
            "drivers": _drivers(srow, row),
        })
    cases.sort(key=lambda c: -c["assets_bn"])
    return metrics, cases


def train_and_score(panel, failures):
    feats = build_features(panel)
    labeled_full = add_labels(feats, failures)
    as_of = labeled_full["REPDTE"].max()
    out_of_scope = labeled_full[(labeled_full["REPDTE"] == as_of) & (labeled_full["ASSET"] >= SCOPE_MAX_ASSETS)]
    labeled_all = labeled_full[labeled_full["ASSET"] < SCOPE_MAX_ASSETS]
    label_cutoff = as_of - pd.Timedelta(days=HORIZON_DAYS)

    metrics, cases = evaluate(labeled_all, failures, as_of)

    train = labeled_all[labeled_all["REPDTE"] <= label_cutoff]
    model = _fit(train)
    latest = labeled_all[labeled_all["REPDTE"] == as_of].copy()
    latest["score"] = model.predict_proba(latest[FEATURE_KEYS])[:, 1]
    latest["pct"] = latest["score"].rank(pct=True) * 100
    sv, _ = shap_values(model, latest)

    importance = np.abs(shap_values(model, train.sample(min(len(train), 40000), random_state=1))[0]).mean(axis=0)
    global_importance = sorted(
        [{"feature": FEATURE_KEYS[i], "mean_abs_shap": round(float(v), 4)} for i, v in enumerate(importance)],
        key=lambda d: -d["mean_abs_shap"])

    fails = failures.dropna(subset=["FAILDATE"])
    failed_since = {int(c): d for c, d in zip(fails["CERT"], fails["FAILDATE"]) if d > as_of}
    banks = []
    for (idx, row), srow in zip(latest.iterrows(), sv):
        failed_on = failed_since.get(int(row["CERT"]))
        banks.append([
            int(row["CERT"]), str(row["NAME"]).title(), str(row["STATE"]).title(),
            round(float(row["ASSET"]) / 1e6, 3), round(float(row["score"]), 5), round(float(row["pct"]), 1),
            _drivers(srow, row), failed_on.strftime("%Y-%m-%d") if failed_on is not None else None,
        ])
    banks.sort(key=lambda b: -b[4])

    medians = {k: None if pd.isna(v) else round(float(v), 2) for k, v in latest[FEATURE_KEYS].median().items()}
    model_meta = {
        "as_of_report_date": as_of.strftime("%Y-%m-%d"),
        "horizon": "Failure within 12 months of the report date",
        "algorithm": "Gradient-boosted decision trees (XGBoost) with exact TreeSHAP explanations",
        "features": [{"key": k, "label": l, "unit": u, "description": d, "median_latest": medians.get(k)}
                     for k, l, u, d in FEATURES],
        "final_model_training": {
            "period": f"{train['REPDTE'].min():%Y-%m} to {train['REPDTE'].max():%Y-%m}",
            "rows": int(len(train)), "failure_rows": int(train["label"].sum()),
        },
        "scope": {
            "max_assets_bn": SCOPE_MAX_ASSETS / 1e6,
            "excluded_latest": sorted(
                [{"name": str(r["NAME"]).title(), "assets_bn": round(float(r["ASSET"]) / 1e6, 1)} for _, r in out_of_scope.iterrows()],
                key=lambda d: -d["assets_bn"]),
        },
        "validation": metrics,
        "case_studies": cases,
        "global_importance": global_importance,
        "score_distribution": {
            "banks": int(len(latest)),
            "above_1pct": int((latest["score"] >= 0.01).sum()),
            "above_5pct": int((latest["score"] >= 0.05).sum()),
            "above_20pct": int((latest["score"] >= 0.20).sum()),
        },
    }
    columns = ["cert", "name", "state", "assets_bn", "score", "percentile", "drivers", "failed_on"]
    # Out-of-scope banks are returned unscored so state totals still include them.
    latest_all = pd.concat([latest, out_of_scope.assign(score=np.nan, pct=np.nan)], ignore_index=True)
    return model_meta, {"as_of_report_date": as_of.strftime("%Y-%m-%d"), "columns": columns, "rows": banks}, latest_all
