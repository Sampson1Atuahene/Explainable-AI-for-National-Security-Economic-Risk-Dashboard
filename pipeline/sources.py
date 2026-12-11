"""Public-data fetchers for the ATLAS data pipeline.

All sources are public U.S. government data:
- FDIC BankFind Suite API (https://api.fdic.gov/banks): bank financial reports
  (Call Report ratios) and the historical list of failed banks.
- Federal Reserve Bank of St. Louis FRED (https://fred.stlouisfed.org): only
  series produced by U.S. public agencies (Federal Reserve, BLS, Treasury).
"""
import csv
import io
import json
import os
import time
import urllib.parse
import urllib.request

import pandas as pd

FDIC_API = "https://api.fdic.gov/banks"
FRED_CSV = "https://fred.stlouisfed.org/graph/fredgraph.csv"
FRED_API = "https://api.stlouisfed.org/fred/series/observations"
USER_AGENT = "ATLAS-research-pipeline/2.0 (+https://github.com/Sampson1Atuahene/Explainable-AI-for-National-Security-Economic-Risk-Dashboard)"

FDIC_FIELDS = [
    "CERT", "REPDTE", "NAMEFULL", "STNAME", "ASSET", "DEP", "DEPUNINS", "EQ",
    "RBC1AAJ", "RBCRWAJ", "NCLNLS", "LNLSGR", "LNLSNET", "NTLNLSR", "ROA", "NIMY",
    "SC", "SCAF", "SCAA", "SCHF", "SCHA", "CHBAL", "BRO", "OTHBFHLB",
    "LNRENRES", "LNREMULT", "LNRECONS",
]


def http_get(url, retries=4, timeout=90):
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read().decode("utf-8")
        except Exception as exc:  # network errors are retried
            last = exc
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"GET failed after {retries} attempts: {url}: {last}")


def fdic(endpoint, params):
    query = urllib.parse.urlencode(params, safe=",:[]*")
    payload = json.loads(http_get(f"{FDIC_API}/{endpoint}?{query}"))
    return [row["data"] for row in payload.get("data", [])], payload.get("meta", {}).get("total", 0)


def fetch_financials(repdte):
    """All institutions' report for one quarter-end date (YYYYMMDD)."""
    rows, offset = [], 0
    while True:
        batch, total = fdic("financials", {
            "filters": f"REPDTE:{repdte}", "fields": ",".join(FDIC_FIELDS),
            "limit": 10000, "offset": offset,
        })
        rows.extend(batch)
        offset += len(batch)
        if not batch or offset >= total:
            break
    return pd.DataFrame(rows)


def fetch_failures():
    rows, _ = fdic("failures", {
        "fields": "CERT,NAME,FAILDATE,QBFASSET,QBFDEP,COST,CITYST,PSTALP,RESTYPE",
        "limit": 10000, "sort_by": "FAILDATE", "sort_order": "DESC",
    })
    df = pd.DataFrame(rows)
    df["FAILDATE"] = pd.to_datetime(df["FAILDATE"], format="%m/%d/%Y", errors="coerce")
    return df


def latest_reported_quarter():
    rows, _ = fdic("financials", {"fields": "REPDTE", "limit": 1, "sort_by": "REPDTE", "sort_order": "DESC"})
    return rows[0]["REPDTE"]


def fetch_fred(series_id):
    """One FRED series as a pandas Series indexed by date (missing values dropped).

    Uses the official FRED API when a FRED_API_KEY environment variable is set
    (free key from https://fred.stlouisfed.org/docs/api/api_key.html), and the
    public CSV download otherwise.
    """
    api_key = os.environ.get("FRED_API_KEY", "").strip()
    if api_key:
        query = urllib.parse.urlencode({"series_id": series_id, "api_key": api_key, "file_type": "json"})
        payload = json.loads(http_get(f"{FRED_API}?{query}", retries=2, timeout=30))
        obs = [(o["date"], o["value"]) for o in payload.get("observations", []) if o.get("value") not in ("", ".", None)]
        if not obs:
            raise RuntimeError(f"No FRED observations for {series_id}")
        return pd.Series([float(v) for _, v in obs], index=pd.to_datetime([d for d, _ in obs]), name=series_id)
    text = http_get(f"{FRED_CSV}?id={series_id}", retries=2, timeout=30)
    reader = csv.reader(io.StringIO(text))
    header = next(reader)
    if len(header) < 2 or series_id not in header[1]:
        raise RuntimeError(f"Unexpected FRED response for {series_id}: {header}")
    dates, values = [], []
    for row in reader:
        if len(row) < 2 or row[1] in ("", "."):
            continue
        dates.append(row[0])
        values.append(float(row[1]))
    return pd.Series(values, index=pd.to_datetime(dates), name=series_id)
