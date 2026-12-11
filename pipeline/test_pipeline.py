"""Tests for the ATLAS data pipeline (run: python -m unittest pipeline/test_pipeline.py)."""
import os
import sys
import unittest

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(__file__))
import bank_model  # noqa: E402
import build_data  # noqa: E402
import stress  # noqa: E402


def bank_row(cert, repdte, **overrides):
    row = {"CERT": cert, "REPDTE": repdte, "NAMEFULL": f"BANK {cert}", "STNAME": "CALIFORNIA", "ASSET": 1000.0,
           "DEP": 800.0, "DEPUNINS": 400.0, "EQ": 100.0, "RBC1AAJ": 9.0, "RBCRWAJ": 14.0, "NCLNLS": 6.0,
           "LNLSGR": 600.0, "LNLSNET": 590.0, "NTLNLSR": 0.2, "ROA": 1.0, "NIMY": 3.0, "SC": 200.0, "SCAF": 100.0,
           "SCAA": 110.0, "SCHF": 90.0, "SCHA": 100.0, "CHBAL": 50.0, "BRO": 0.0, "OTHBFHLB": 30.0,
           "LNRENRES": 150.0, "LNREMULT": 50.0, "LNRECONS": 40.0}
    row.update(overrides)
    return row


class FeatureTests(unittest.TestCase):
    def test_ratios(self):
        f = bank_model.build_features(pd.DataFrame([bank_row(1, "20221231")]))
        r = f.iloc[0]
        self.assertAlmostEqual(r["equity_to_assets"], 10.0)
        self.assertAlmostEqual(r["uninsured_share"], 50.0)
        # (90-100) + (100-110) = -20 unrealized, over equity 100 -> -20%
        self.assertAlmostEqual(r["unrealized_securities"], -20.0)
        self.assertAlmostEqual(r["cre_to_equity"], 240.0)

    def test_asset_growth_uses_same_quarter_a_year_earlier(self):
        rows = [bank_row(1, q, ASSET=a) for q, a in
                [("20220331", 100), ("20220630", 110), ("20220930", 120), ("20221231", 130), ("20230331", 150)]]
        f = bank_model.build_features(pd.DataFrame(rows))
        self.assertAlmostEqual(f[f["REPDTE"] == pd.Timestamp("2023-03-31")]["asset_growth"].iloc[0], 50.0)
        self.assertTrue(pd.isna(f[f["REPDTE"] == pd.Timestamp("2022-12-31")]["asset_growth"].iloc[0]))


class LabelTests(unittest.TestCase):
    def test_failure_within_12_months_only(self):
        rows = [bank_row(24735, q) for q in ("20211231", "20220331", "20221231")]
        f = bank_model.build_features(pd.DataFrame(rows))
        failures = pd.DataFrame([{"CERT": 24735, "FAILDATE": pd.Timestamp("2023-03-10"), "RESTYPE": "FAILURE"}])
        labeled = bank_model.add_labels(f, failures).set_index("REPDTE")["label"]
        self.assertEqual(labeled[pd.Timestamp("2022-12-31")], 1)
        self.assertEqual(labeled[pd.Timestamp("2022-03-31")], 1)
        self.assertEqual(labeled[pd.Timestamp("2021-12-31")], 0)

    def test_assistance_transactions_are_not_failures(self):
        f = bank_model.build_features(pd.DataFrame([bank_row(5, "20221231")]))
        failures = pd.DataFrame([{"CERT": 5, "FAILDATE": pd.Timestamp("2023-02-01"), "RESTYPE": "ASSISTANCE"}])
        self.assertEqual(bank_model.add_labels(f, failures)["label"].iloc[0], 0)


class StressTests(unittest.TestCase):
    def test_contributions_sum_to_composite(self):
        idx = pd.date_range("1990-01-01", "2026-10-01", freq="MS")
        rng = np.random.default_rng(0)
        raw = {c["id"]: pd.Series(rng.normal(size=len(idx)).cumsum(), index=idx) for c in stress.COMPONENTS}
        raw["CPIAUCSL"] = pd.Series(np.exp(np.linspace(4.9, 5.8, len(idx))), index=idx)
        out = stress.build_stress(raw)
        total = sum(c["contribution"] for c in out["components"] if c["contribution"] is not None)
        self.assertAlmostEqual(total, out["composite"]["latest"], places=2)
        self.assertIn(out["composite"]["band"], {"low", "normal", "elevated", "high"})

    def test_missing_series_is_tolerated(self):
        idx = pd.date_range("1990-01-01", "2026-10-01", freq="MS")
        raw = {c["id"]: pd.Series(np.arange(len(idx), dtype=float), index=idx) for c in stress.COMPONENTS[:5]}
        self.assertEqual(stress.build_stress(raw)["composite"]["components_used"], 5)


class ScopeTests(unittest.TestCase):
    def test_largest_banks_are_excluded_from_scoring(self):
        panel, failures, _ = build_data.load_synthetic()
        latest = panel["REPDTE"].max()
        big = panel[panel["REPDTE"] == latest].index[0]
        panel.loc[big, "ASSET"] = bank_model.SCOPE_MAX_ASSETS * 2
        cert = int(panel.loc[big, "CERT"])
        meta, banks, _ = bank_model.train_and_score(panel, failures)
        self.assertNotIn(cert, [r[0] for r in banks["rows"]])
        self.assertEqual(len(meta["scope"]["excluded_latest"]), 1)


class EndToEndTests(unittest.TestCase):
    def test_synthetic_build_produces_valid_outputs(self):
        panel, failures, fred = build_data.load_synthetic()
        meta, banks, latest = bank_model.train_and_score(panel, failures)
        self.assertEqual(len(banks["rows"]), int(latest["score"].notna().sum()))
        self.assertGreater(meta["validation"]["roc_auc"], 0.7)
        scores = [r[4] for r in banks["rows"]]
        self.assertEqual(scores, sorted(scores, reverse=True))
        self.assertTrue(all(0 <= s <= 1 for s in scores))


if __name__ == "__main__":
    unittest.main()
