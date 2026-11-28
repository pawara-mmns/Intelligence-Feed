"""Unit tests for Germany Intelligence Hub Python pipeline (stdlib unittest)."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from pipeline.collectors import parse_rss_xml, validate_allowed_url
from pipeline.filters import (
    canonicalize_url,
    detect_language,
    filter_and_deduplicate,
)
from pipeline.models import RawItem
from pipeline.quota_guard import QuotaGuard, UnprocessedQueue
from pipeline.summarizer import summarize_batch


class TestFiltersAndDeduplication(unittest.TestCase):
    def test_canonicalize_url_strips_tracking_and_blocks_unsafe_schemes(self) -> None:
        clean = canonicalize_url(
            "https://www.make-it-in-germany.com/en/visa/?utm_source=x&id=42&fbclid=abc#top"
        )
        self.assertEqual(clean, "https://www.make-it-in-germany.com/en/visa?id=42")
        self.assertIsNone(canonicalize_url("javascript:alert(1)"))
        self.assertIsNone(canonicalize_url("ftp://example.com/file"))

    def test_multilingual_detection_en_de_si(self) -> None:
        self.assertEqual(detect_language("ජර්මනිය රැකියා සහ චාන්සන්කාර්ටේ වීසා"), "si")
        self.assertEqual(detect_language("Fachinformatiker für Systemintegration und Netzwerk"), "de")
        self.assertEqual(detect_language("Cloud Engineer Data Center Frankfurt"), "en")

    def test_deterministic_dedupe_and_relevance_scoring_before_ai(self) -> None:
        raw = [
            RawItem(
                source_id="arbeitsagentur_jobs",
                source_name="Bundesagentur für Arbeit",
                trust_tier="official",
                title="Data Center Network Engineer (BGP/Linux) Frankfurt",
                raw_excerpt="Operating hyperscale Rechenzentrum backbone and cloud peering in Frankfurt, Germany.",
                provenance_url="https://www.arbeitsagentur.de/jobsuche/jobdetail/123?utm_source=mail",
                default_track="jobs_it_cloud",
            ),
            RawItem(
                source_id="arbeitsagentur_jobs",
                source_name="Bundesagentur für Arbeit",
                trust_tier="official",
                title="Data Center Network Engineer (BGP/Linux) Frankfurt",
                raw_excerpt="Operating hyperscale Rechenzentrum backbone and cloud peering in Frankfurt, Germany.",
                provenance_url="https://www.arbeitsagentur.de/jobsuche/jobdetail/123?utm_campaign=rss",
                default_track="jobs_it_cloud",
            ),
            RawItem(
                source_id="gdelt_germany_doc",
                source_name="GDELT",
                trust_tier="public_index",
                title="Celebrity sports gossip unrelated",
                raw_excerpt="Random match highlights in Brazil with no relevance.",
                provenance_url="https://example.org/unrelated",
            ),
        ]
        kept, deduped, dropped = filter_and_deduplicate(raw, min_score=35)
        self.assertEqual(len(kept), 1)
        self.assertEqual(deduped, 1)
        self.assertEqual(dropped, 1)
        self.assertEqual(kept[0].track, "jobs_it_cloud")
        self.assertGreaterEqual(kept[0].relevance_score, 70)


class TestQuotaGuardAndQueue(unittest.TestCase):
    def test_hard_blocks_paid_models_and_enforces_daily_cap(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ledger = Path(tmp) / "quota.json"
            guard = QuotaGuard(
                ledger_path=ledger,
                max_daily_requests=2,
                max_daily_tokens=5000,
                allow_paid_fallback=False,
            )

            ok_free, _ = guard.can_consume("gemini", "gemini-2.5-flash", 1000)
            self.assertTrue(ok_free)

            ok_paid_or, reason_or = guard.can_consume("openrouter", "openai/gpt-4o", 1000)
            self.assertFalse(ok_paid_or)
            self.assertIn(":free", reason_or)

            ok_unknown, _ = guard.can_consume("anthropic", "claude-opus", 1000)
            self.assertFalse(ok_unknown)

            guard.record_usage("gemini", 1200)
            guard.record_usage("gemini", 1200)
            ok_third, reason_cap = guard.can_consume("gemini", "gemini-2.5-flash", 1000)
            self.assertFalse(ok_third)
            self.assertIn("cap reached", reason_cap)

    def test_unprocessed_queue_persists_when_no_api_key(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            guard = QuotaGuard(Path(tmp) / "quota.json", max_daily_requests=5)
            queue = UnprocessedQueue(Path(tmp) / "queue.json")
            raw = [
                RawItem(
                    source_id="bamf_press_rss",
                    source_name="BAMF RSS",
                    trust_tier="official",
                    title="Chancenkarte und Blaue Karte EU Update",
                    raw_excerpt="Neue Hinweise zur Fachkräfteeinwanderung in Deutschland.",
                    provenance_url="https://www.bamf.de/DE/Startseite/startseite_node.html",
                    default_track="visa_immigration",
                )
            ]
            kept, _, _ = filter_and_deduplicate(raw)
            results = summarize_batch(kept, quota_guard=guard, queue=queue, dry_run=False)
            self.assertEqual(len(results), 1)
            self.assertEqual(results[0].processing_status, "queued_quota")
            self.assertEqual(queue.size(), 1)
            popped = queue.pop_batch(5)
            self.assertEqual(len(popped), 1)
            self.assertEqual(queue.size(), 0)


class TestCollectorsAndSecurity(unittest.TestCase):
    def test_outbound_host_allowlist_blocks_arbitrary_ssrf_targets(self) -> None:
        validate_allowed_url("https://api.gdeltproject.org/api/v2/doc/doc?format=json")
        with self.assertRaises(ValueError):
            validate_allowed_url("http://169.254.169.254/latest/meta-data/")
        with self.assertRaises(ValueError):
            validate_allowed_url("https://evil.example.com/scrape")

    def test_rss_and_atom_parser(self) -> None:
        rss = """<?xml version="1.0" encoding="UTF-8"?>
        <rss version="2.0"><channel><item>
          <title>Top-Thema: Rechenzentren in Frankfurt</title>
          <link>https://www.dw.com/de/top-thema-rechenzentren/a-123456</link>
          <description>Deutsch lernen mit Vokabeln für B1.</description>
          <pubDate>Fri, 27 Nov 2026 09:00:00 GMT</pubDate>
        </item></channel></rss>"""
        parsed = parse_rss_xml(rss, "dw_learn_german_rss", "DW", "official", "german_learning", "de")
        self.assertEqual(len(parsed), 1)
        self.assertEqual(parsed[0].title, "Top-Thema: Rechenzentren in Frankfurt")


if __name__ == "__main__":
    unittest.main()
