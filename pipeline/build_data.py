"""Build the static data files served with the ATLAS web app.

Usage:
  python pipeline/build_data.py --out public/data            # live public data
  python pipeline/build_data.py --out /tmp/data --synthetic  # offline test data

Outputs (JSON and CSV) are written to --out and published with the site, so
the app never depends on a live API call for these pages.
"""
import argparse
import datetime as dt
import json
import os
import sys
import time

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(__file__))
import bank_model  # noqa: E402
import sources  # noqa: E402
import stress  # noqa: E402

STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado",
    "CT": "Connecticut", "DE": "Delaware", "DC": "District Of Columbia", "FL": "Florida", "GA": "Georgia",
    "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas",
    "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan",
    "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
    "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York", "NC": "North Carolina",
    "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island",
    "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
    "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
}


def quarter_ends(start_year, last_repdte):
    last = pd.Timestamp(last_repdte)
    out = []
    for year in range(start_year, last.year + 1):
        for md in ("0331", "0630", "0930", "1231"):
            d = pd.Timestamp(f"{year}{md}")
            if d <= last:
                out.append(d.strftime("%Y%m%d"))
    return out


# ---------------------------------------------------------------- live data --
def load_live(start_year, log):
    latest = sources.latest_reported_quarter()
    log(f"FDIC latest report date: {latest}")
    frames = []
    for q in quarter_ends(start_year, latest):
        df = sources.fetch_financials(q)
        log(f"  FDIC {q}: {len(df)} banks")
        frames.append(df)
    panel = pd.concat(frames, ignore_index=True)
    failures = sources.fetch_failures()
    log(f"FDIC failures: {len(failures)} records")
    fred = load_fred([c["id"] for c in stress.COMPONENTS + stress.CONTEXT] + [f"{s}UR" for s in STATES], log)
    return panel, failures, fred


def load_fred(series_ids, log, max_consecutive_failures=3, budget_seconds=900):
    """Download FRED series; stop early if the service is unreachable or too slow."""
    fred, failures_in_row, start = {}, 0, time.time()
    for sid in series_ids:
        if failures_in_row >= max_consecutive_failures or time.time() - start > budget_seconds:
            log(f"  FRED unavailable or too slow; skipping remaining series from {sid}")
            break
        try:
            fred[sid] = sources.fetch_fred(sid)
            failures_in_row = 0
            log(f"  FRED {sid}: {len(fred[sid])} observations")
        except Exception as exc:  # keep going without that series
            failures_in_row += 1
            log(f"  FRED {sid} skipped: {exc}")
    log(f"FRED series loaded: {len(fred)}")
    return fred


# ----------------------------------------------------------- synthetic data --
def load_synthetic(seed=3):
    """Small fake data set with the same shape as the live sources (for tests)."""
    rng = np.random.default_rng(seed)
    quarters = quarter_ends(2006, "20260930")
    certs = np.arange(1000, 1600)
    state_codes = list(STATES)
    bank_state = {c: STATES[state_codes[i % len(state_codes)]].upper() for i, c in enumerate(certs)}
    risk = {c: rng.normal() for c in certs}
    rows, failures = [], []
    failed = set()
    for q in quarters:
        t = pd.Timestamp(q)
        crisis = 1.0 if 2008 <= t.year <= 2011 else (0.6 if t.year == 2023 else 0.0)
        for c in certs:
            if c in failed:
                continue
            r = risk[c] + rng.normal(scale=0.3)
            asset = float(np.exp(rng.normal(13, 1.2)))
            eq = asset * max(0.02, 0.1 - 0.02 * r + rng.normal(scale=0.01))
            dep = asset * 0.8
            rows.append({
                "CERT": int(c), "REPDTE": q, "NAMEFULL": f"SYNTHETIC BANK {c}", "STNAME": bank_state[c],
                "ASSET": asset, "DEP": dep, "DEPUNINS": dep * min(0.9, max(0.05, 0.3 + 0.1 * r)), "EQ": eq,
                "RBC1AAJ": eq / asset * 100, "RBCRWAJ": eq / asset * 160, "NCLNLS": asset * 0.6 * max(0, 0.01 + 0.01 * r),
                "LNLSGR": asset * 0.6, "LNLSNET": asset * 0.59, "NTLNLSR": max(0, 0.3 + 0.3 * r), "ROA": 1 - 0.5 * r,
                "NIMY": 3.2 + rng.normal(scale=0.3), "SC": asset * 0.2, "SCAF": asset * 0.1, "SCAA": asset * (0.1 + 0.005 * r),
                "SCHF": asset * 0.1, "SCHA": asset * 0.1, "CHBAL": asset * 0.05, "BRO": dep * max(0, 0.05 + 0.03 * r),
                "OTHBFHLB": asset * 0.03, "LNRENRES": asset * 0.15, "LNREMULT": asset * 0.05, "LNRECONS": asset * 0.04,
            })
            if r > 1.6 and rng.random() < 0.02 + 0.06 * crisis:
                failed.add(c)
                failures.append({"CERT": int(c), "NAME": f"SYNTHETIC BANK {c}", "CITYST": "TESTVILLE, XX",
                                 "PSTALP": state_codes[(c - 1000) % len(state_codes)],
                                 "FAILDATE": t + pd.Timedelta(days=int(rng.integers(30, 330))),
                                 "QBFASSET": asset, "QBFDEP": dep, "COST": asset * 0.1, "RESTYPE": "FAILURE"})
    idx = pd.date_range("1990-01-01", "2026-11-01", freq="MS")
    base = np.cumsum(rng.normal(size=len(idx))) * 0.1
    fred = {c["id"]: pd.Series(base + rng.normal(size=len(idx)), index=idx) for c in stress.COMPONENTS}
    fred["CPIAUCSL"] = pd.Series(np.exp(np.linspace(4.9, 5.8, len(idx))), index=idx)
    fred["FEDFUNDS"] = pd.Series(np.clip(base + 3, 0, None), index=idx)
    for s in STATES:
        fred[f"{s}UR"] = pd.Series(4 + rng.normal(size=len(idx)) * 0.3, index=idx)
    return pd.DataFrame(rows), pd.DataFrame(failures), fred


# ------------------------------------------------------------------ outputs --
def build_states(latest_scored, failures, fred):
    out = []
    abbr_by_name = {v.upper(): k for k, v in STATES.items()}
    latest_scored = latest_scored.assign(ABBR=latest_scored["STATE"].astype(str).str.upper().map(abbr_by_name))
    top_decile = latest_scored["score"].quantile(0.9)
    fails = failures[failures["RESTYPE"].fillna("FAILURE").str.upper() == "FAILURE"]  # exclude assistance deals
    fails = fails[fails["FAILDATE"] >= pd.Timestamp("2008-01-01")]
    for abbr, name in STATES.items():
        banks = latest_scored[latest_scored["ABBR"] == abbr]
        f = fails[fails["PSTALP"] == abbr]
        ur = fred.get(f"{abbr}UR")
        entry = {
            "code": abbr, "name": name, "banks": int(len(banks)),
            "assets_bn": round(float(banks["ASSET"].sum()) / 1e6, 1),
            "median_score": None if banks["score"].dropna().empty else round(float(banks["score"].median()), 5),
            "high_risk_banks": int((banks["score"] >= top_decile).sum()),
            "high_risk_share": None if banks["score"].dropna().empty else round(float((banks["score"].dropna() >= top_decile).mean() * 100), 1),
            "failures_since_2008": int(len(f)),
            "failed_assets_since_2008_bn": round(float(pd.to_numeric(f["QBFASSET"], errors="coerce").sum()) / 1e6, 1),
        }
        if ur is not None and not ur.dropna().empty:
            s = ur.dropna()
            year_ago = s[s.index <= s.index.max() - pd.DateOffset(months=12)]
            entry.update({
                "unemployment": round(float(s.iloc[-1]), 1),
                "unemployment_month": s.index.max().strftime("%Y-%m"),
                "unemployment_change_12m": None if year_ago.empty else round(float(s.iloc[-1] - year_ago.iloc[-1]), 1),
            })
        out.append(entry)
    return out


def build_failures(failures):
    f = failures[failures["FAILDATE"] >= pd.Timestamp("2000-01-01")].copy()
    f = f[f["RESTYPE"].fillna("FAILURE").str.upper() == "FAILURE"].sort_values("FAILDATE", ascending=False)
    rows = []
    for _, r in f.iterrows():
        rows.append({
            "cert": int(r["CERT"]), "name": str(r["NAME"]).title(), "city_state": str(r.get("CITYST", "")).title(),
            "state": r.get("PSTALP"), "fail_date": r["FAILDATE"].strftime("%Y-%m-%d"),
            "assets_m": None if pd.isna(r.get("QBFASSET")) else round(float(r["QBFASSET"]) / 1e3, 1),
            "deposits_m": None if pd.isna(r.get("QBFDEP")) else round(float(r["QBFDEP"]) / 1e3, 1),
            "estimated_cost_m": None if pd.isna(r.get("COST")) else round(float(r["COST"]) / 1e3, 1),
        })
    by_year = f.groupby(f["FAILDATE"].dt.year).agg(count=("CERT", "size"), assets=("QBFASSET", lambda s: pd.to_numeric(s, errors="coerce").sum()))
    summary = [{"year": int(y), "failures": int(r["count"]), "assets_bn": round(float(r["assets"]) / 1e6, 1)} for y, r in by_year.iterrows()]
    return {"failures": rows, "by_year": summary}


def write_json(path, payload):
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, separators=(",", ":"), allow_nan=False, default=str)


def clean(obj):
    """Replace NaN/inf with None so the JSON is valid."""
    if isinstance(obj, dict):
        return {k: clean(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [clean(v) for v in obj]
    if isinstance(obj, float) and (np.isnan(obj) or np.isinf(obj)):
        return None
    return obj


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--synthetic", action="store_true")
    ap.add_argument("--start-year", type=int, default=2006)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    log = lambda msg: print(msg, flush=True)  # noqa: E731
    provenance = {"generated_utc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                  "synthetic_test_data": bool(args.synthetic)}
    out = lambda name: os.path.join(args.out, name)  # noqa: E731
    failed_sections = []

    def section(name, fn):
        """Run one output section; on error keep any previously published file."""
        try:
            fn()
            log(f"[ok] {name}")
        except Exception as exc:  # one failing source must not block the others
            failed_sections.append(name)
            log(f"[FAILED] {name}: {exc!r} (previous files, if any, are kept)")

    if args.synthetic:
        panel, failures, fred = load_synthetic()
    else:
        panel, failures, fred = None, None, {}
        try:
            panel, failures, fred = load_live(args.start_year, log)
        except Exception as exc:
            log(f"[FAILED] FDIC download: {exc!r}")
            fred = load_fred([c["id"] for c in stress.COMPONENTS + stress.CONTEXT], log)

    def do_stress():
        stress_out = stress.build_stress(fred)
        log(f"Stress composite {stress_out['latest_month']}: {stress_out['composite']['latest']}")
        write_json(out("stress.json"), clean({**provenance, **stress_out}))
        pd.DataFrame(stress_out["composite"]["history"], columns=["month", "composite_z"]).to_csv(
            out("stress_composite.csv"), index=False)

    def do_banks():
        if panel is None:
            raise RuntimeError("FDIC data unavailable")
        model_meta, bank_rows, latest_scored = bank_model.train_and_score(panel, failures)
        log(f"Model validation: {model_meta['validation']}")
        write_json(out("bank_model.json"), clean({**provenance, **model_meta}))
        write_json(out("banks_latest.json"), clean({**provenance, **bank_rows}))
        feat = [f[0] for f in bank_model.FEATURES]
        latest_scored.sort_values("score", ascending=False)[["CERT", "NAME", "STATE", "ASSET", "score"] + feat].rename(
            columns={"CERT": "fdic_cert", "NAME": "bank", "STATE": "state", "ASSET": "total_assets_thousands",
                     "score": "model_failure_probability_12m"}).to_csv(out("banks_latest.csv"), index=False)
        states = build_states(latest_scored, failures, fred)
        write_json(out("states.json"), clean({**provenance, "as_of_report_date": model_meta["as_of_report_date"],
                                              "states": states}))
        pd.DataFrame(states).to_csv(out("states.csv"), index=False)

    def do_failures():
        if failures is None:
            raise RuntimeError("FDIC failure list unavailable")
        fail_out = build_failures(failures)
        write_json(out("failures.json"), clean({**provenance, **fail_out}))
        pd.DataFrame(fail_out["failures"]).to_csv(out("failures.csv"), index=False)

    section("stress", do_stress)
    section("banks", do_banks)
    section("failures", do_failures)

    files = sorted(f for f in os.listdir(args.out) if f != "manifest.json")
    write_json(out("manifest.json"), {**provenance, "files": files, "failed_sections": failed_sections})
    log("Files: " + ", ".join(files))
    if len(failed_sections) == 3:
        sys.exit(1)


if __name__ == "__main__":
    main()
