"""U.S. financial-stress composite with exact component attribution.

Each component is converted to a monthly series, transformed so that higher
values mean more stress, and standardized (z-score) over its full history.
The composite is the average of the available component z-scores, so each
component's contribution is exactly z / n. The contributions therefore add
up to the composite value, which makes the index fully explainable.
"""
import numpy as np
import pandas as pd

COMPONENTS = [
    {"id": "STLFSI4", "title": "St. Louis Fed Financial Stress Index", "source": "Federal Reserve Bank of St. Louis",
     "unit": "index", "transform": "level", "sign": 1, "group": "Market stress"},
    {"id": "NFCI", "title": "Chicago Fed National Financial Conditions Index", "source": "Federal Reserve Bank of Chicago",
     "unit": "index", "transform": "level", "sign": 1, "group": "Financial conditions"},
    {"id": "T10Y3M", "title": "10-year minus 3-month Treasury yield spread", "source": "Federal Reserve Board (H.15)",
     "unit": "percentage points", "transform": "level", "sign": -1, "group": "Yield curve"},
    {"id": "DRTSCILM", "title": "Banks tightening business-loan standards", "source": "Federal Reserve Senior Loan Officer Survey",
     "unit": "net % of banks", "transform": "level", "sign": 1, "group": "Credit supply"},
    {"id": "DRALACBS", "title": "Delinquency rate, all bank loans", "source": "Federal Reserve Board",
     "unit": "%", "transform": "level", "sign": 1, "group": "Credit quality"},
    {"id": "DRCRELEXFACBS", "title": "Delinquency rate, commercial real-estate loans", "source": "Federal Reserve Board",
     "unit": "%", "transform": "level", "sign": 1, "group": "Credit quality"},
    {"id": "UNRATE", "title": "Unemployment rate, 12-month change", "source": "U.S. Bureau of Labor Statistics",
     "unit": "percentage points", "transform": "change12", "sign": 1, "group": "Labor market"},
    {"id": "CPIAUCSL", "title": "Inflation distance from 2% target", "source": "U.S. Bureau of Labor Statistics",
     "unit": "percentage points", "transform": "inflation_gap", "sign": 1, "group": "Prices"},
]
CONTEXT = [
    {"id": "FEDFUNDS", "title": "Effective federal funds rate", "source": "Federal Reserve Board", "unit": "%"},
]
START = "1990-01-01"
MIN_COMPONENTS = 4


def to_monthly(series):
    return series.resample("MS").last().ffill(limit=2)


def transform(raw_monthly, kind):
    if kind == "change12":
        return raw_monthly - raw_monthly.shift(12)
    if kind == "inflation_gap":
        yoy = (raw_monthly / raw_monthly.shift(12) - 1) * 100
        return (yoy - 2.0).abs()
    return raw_monthly


def band(z):
    if z >= 1.0:
        return "high"
    if z >= 0.5:
        return "elevated"
    if z > -0.5:
        return "normal"
    return "low"


def build_stress(raw):
    """raw: dict of FRED id -> pandas Series (any frequency)."""
    comp_meta, zs, displayed = [], {}, {}
    for comp in COMPONENTS:
        series = raw.get(comp["id"])
        if series is None or series.dropna().empty:
            continue
        monthly = to_monthly(series[series.index >= pd.Timestamp(START) - pd.DateOffset(months=13)])
        value = transform(monthly, comp["transform"]).loc[START:]
        value = value.dropna()
        if len(value) < 36:
            continue
        signed = value * comp["sign"]
        z = (signed - signed.mean()) / signed.std(ddof=0)
        zs[comp["id"]] = z
        displayed[comp["id"]] = value
        comp_meta.append(comp)

    if len(zs) < MIN_COMPONENTS:
        raise RuntimeError(f"Only {len(zs)} stress components available")

    zframe = pd.DataFrame(zs)
    counts = zframe.notna().sum(axis=1)
    composite = zframe.mean(axis=1, skipna=True)[counts >= MIN_COMPONENTS]
    latest_date = composite.index.max()
    latest_row = zframe.loc[latest_date]
    n_latest = int(latest_row.notna().sum())

    components = []
    for comp in comp_meta:
        cid = comp["id"]
        z_latest = latest_row.get(cid)
        raw_series = raw[cid].dropna()
        value_series = displayed[cid]
        hist = value_series.loc["2005-01-01":]
        components.append({
            **{k: comp[k] for k in ("id", "title", "source", "unit", "group")},
            "transformation": comp["transform"],
            "higher_means_more_stress": comp["sign"] > 0,
            "latest_observation_date": raw_series.index.max().strftime("%Y-%m-%d"),
            "latest_raw_value": round(float(raw_series.iloc[-1]), 4),
            "latest_value": None if value_series.empty else round(float(value_series.iloc[-1]), 4),
            "z": None if pd.isna(z_latest) else round(float(z_latest), 3),
            "contribution": None if pd.isna(z_latest) else round(float(z_latest) / n_latest, 3),
            "history": [[d.strftime("%Y-%m"), round(float(v), 3)] for d, v in hist.items()],
            "url": f"https://fred.stlouisfed.org/series/{cid}",
        })
    components.sort(key=lambda c: -(c["contribution"] if c["contribution"] is not None else -99))

    latest = float(composite.iloc[-1])
    pct = float((composite <= latest).mean() * 100)
    ranked = [c for c in components if c["contribution"] is not None]
    up = [c for c in ranked if c["contribution"] > 0][:2]
    down = sorted([c for c in ranked if c["contribution"] < 0], key=lambda c: c["contribution"])[:2]
    text = (f"The composite stands at {latest:+.2f} standard deviations ({band(latest)} stress), "
            f"higher than {pct:.0f}% of months since {composite.index.min().year}. ")
    if up:
        text += "Adding to stress: " + "; ".join(f"{c['title']} ({c['contribution']:+.2f})" for c in up) + ". "
    if down:
        text += "Easing stress: " + "; ".join(f"{c['title']} ({c['contribution']:+.2f})" for c in down) + "."

    episodes = {"2008-10": "2008 crisis", "2020-04": "COVID-19", "2023-03": "2023 bank failures"}
    benchmark = None
    if "STLFSI4" in zs:
        others = zframe.drop(columns=["STLFSI4"])
        others = others.mean(axis=1, skipna=True)[others.notna().sum(axis=1) >= MIN_COMPONENTS - 1]
        aligned = pd.concat([others, zs["STLFSI4"]], axis=1).dropna()
        if len(aligned) > 24:
            benchmark = round(float(aligned.corr().iloc[0, 1]), 3)

    return {
        "latest_month": latest_date.strftime("%Y-%m"),
        "composite": {
            "latest": round(latest, 3), "band": band(latest), "percentile": round(pct, 1),
            "components_used": n_latest,
            "history": [[d.strftime("%Y-%m"), round(float(v), 3)] for d, v in composite.loc["2000-01-01":].items()],
        },
        "explanation": text.strip(),
        "episodes": [{"month": m, "label": l, "value": round(float(composite.get(pd.Timestamp(m + "-01"), np.nan)), 3)}
                     for m, l in episodes.items() if pd.Timestamp(m + "-01") in composite.index],
        "correlation_with_stlfsi": benchmark,
        "components": components,
        "context": [
            {**c, "latest_observation_date": raw[c["id"]].dropna().index.max().strftime("%Y-%m-%d"),
             "latest_raw_value": round(float(raw[c["id"]].dropna().iloc[-1]), 3)}
            for c in CONTEXT if c["id"] in raw and not raw[c["id"]].dropna().empty
        ],
        "method": ("Monthly values; quarterly series carried forward up to two months. Each component is transformed so "
                   "higher means more stress and standardized over its history since 1990. The composite is the mean of "
                   "available z-scores (minimum four), so each contribution equals z divided by the number of components."),
    }
