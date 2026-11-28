"""Deterministic filtering, multilingual classification (EN/DE/SI), and deduplication BEFORE AI."""

from __future__ import annotations

import hashlib
import re
from typing import Dict, Iterable, List, Optional, Set, Tuple
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from .models import FilteredItem, RawItem, VALID_TRACKS


TRACKING_QUERY_PARAMS = {
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "fbclid",
    "gclid",
    "ref",
    "mc_cid",
    "mc_eid",
}

TRUST_TIER_BONUS = {
    "official": 25,
    "public_index": 12,
    "community": 8,
}

# Multilingual deterministic keyword taxonomy across DE / EN / SI
TRACK_KEYWORDS: Dict[str, Dict[str, List[str]]] = {
    "jobs_it_cloud": {
        "en": [
            "network engineer",
            "cloud engineer",
            "data center",
            "datacenter",
            "datacentre",
            "devops",
            "kubernetes",
            "linux",
            "bgp",
            "cisco",
            "juniper",
            "aws",
            "azure",
            "gcp",
            "site reliability",
            "sre",
            "infrastructure engineer",
            "fiber optics",
            "noc engineer",
        ],
        "de": [
            "netzwerkadministrator",
            "netzwerktechniker",
            "rechenzentrum",
            "systemadministrator",
            "cloud architekt",
            "it-infrastruktur",
            "netzwerk",
            "cloud-plattform",
        ],
        "si": [
            "ජර්මනිය රැකියා",
            "නෙට්වර්ක්",
            "ක්ලවුඩ්",
            "ඩේටා සෙන්ටර්",
        ],
    },
    "ausbildung": {
        "en": [
            "ausbildung",
            "apprenticeship germany",
            "vocational training germany",
            "dual study",
            "dual training",
            "nursing ausbildung",
            "it ausbildung",
        ],
        "de": [
            "ausbildungsplatz",
            "ausbildung",
            "fachinformatiker",
            "systemintegration",
            "elektroniker",
            "pflegefachmann",
            "ihk",
            "berufsschule",
            "duales studium",
        ],
        "si": [
            "අවුස්බිල්ඩුං",
            "වෘත්තීය පුහුණු",
        ],
    },
    "visa_immigration": {
        "en": [
            "chancenkarte",
            "opportunity card",
            "eu blue card",
            "blue card",
            "blaue karte",
            "skilled immigration",
            "work visa",
            "recognition",
            "anabin",
            "zab",
            "sperrkonto",
            "blocked account",
            "immigration germany",
            "consular services portal",
        ],
        "de": [
            "chancenkarte",
            "blaue karte",
            "fachkräfteeinwanderung",
            "fachkräfteeinwanderungsgesetz",
            "aufenthaltserlaubnis",
            "ausländerbehörde",
            "visum",
            "anerkennung",
            "einbürgerung",
            "bamf",
        ],
        "si": [
            "ජර්මනි වීසා",
            "චාන්සන්කාර්ටේ",
            "බ්ලූ කාඩ්",
            "වීසා",
        ],
    },
    "au_pair": {
        "en": [
            "au pair",
            "au-pair",
            "aupair",
            "host family germany",
            "ral au pair",
        ],
        "de": [
            "au-pair",
            "aupair",
            "gastfamilie",
            "taschengeld",
            "sprachkurs zuschuss",
        ],
        "si": [
            "ඕ පෙයාර්",
        ],
    },
    "german_learning": {
        "en": [
            "learn german",
            "goethe zertifikat",
            "goethe-zertifikat",
            "telc deutsch",
            "testdaf",
            "dw learn german",
            "nicos weg",
            "german a1",
            "german a2",
            "german b1",
            "german b2",
        ],
        "de": [
            "deutsch lernen",
            "sprachkurs",
            "integrationskurs",
            "langsam gesprochene nachrichten",
            "top-thema",
            "wort der woche",
            "goethe-institut",
            "vokabeln",
        ],
        "si": [
            "ජර්මන් භාෂාව",
            "ගොතේ",
        ],
    },
}

GERMANY_GEO_SIGNALS = (
    "germany",
    "deutschland",
    "berlin",
    "frankfurt",
    "munich",
    "münchen",
    "hamburg",
    "stuttgart",
    "köln",
    "cologne",
    "düsseldorf",
    "leipzig",
    "bamf",
    "arbeitsagentur",
    "auswärtiges amt",
    "make-it-in-germany",
    "dw.com",
    "ජර්මනිය",
    "ජර්මනි",
)


def canonicalize_url(raw_url: str) -> Optional[str]:
    """Normalize a provenance URL and reject non-HTTP(S) schemes."""
    if not raw_url or not isinstance(raw_url, str):
        return None
    cleaned = raw_url.strip()
    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return None

    filtered_params = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=False)
        if k.lower() not in TRACKING_QUERY_PARAMS
    ]
    filtered_params.sort(key=lambda pair: pair[0])
    normalized_path = re.sub(r"/+$", "", parsed.path) or "/"
    return urlunparse(
        (
            parsed.scheme.lower(),
            parsed.netloc.lower(),
            normalized_path,
            "",
            urlencode(filtered_params),
            "",
        )
    )


def compute_content_hash(title: str, excerpt: str) -> str:
    """Compute a normalized text fingerprint to catch syndicated duplicates across URLs."""
    normalized = re.sub(r"\W+", " ", f"{title} {excerpt[:240]}".lower()).strip()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:24]


def detect_language(text: str, fallback: str = "en") -> str:
    """Lightweight deterministic language detector for Sinhala, German, and English."""
    if re.search(r"[\u0D80-\u0DFF]", text):
        return "si"
    lowered = f" {text.lower()} "
    german_markers = ("ä", "ö", "ü", "ß", " und ", " für ", " mit ", " der ", " die ", " das ", " stellenangebot", " ausbildung")
    if sum(1 for marker in german_markers if marker in lowered) >= 2:
        return "de"
    return fallback if fallback in ("en", "de", "si") else "en"


def score_and_classify(item: RawItem) -> Tuple[str, int, List[str]]:
    """Deterministically classify track and compute a 0-100 relevance score before any AI call."""
    haystack = f"{item.title} {item.raw_excerpt} {item.location or ''} {item.organization or ''}".lower()
    best_track = item.default_track if item.default_track in VALID_TRACKS else "visa_immigration"
    best_score = 0
    best_matches: List[str] = []

    for track, lang_map in TRACK_KEYWORDS.items():
        matches: List[str] = []
        for keywords in lang_map.values():
            for kw in keywords:
                if kw.lower() in haystack and kw not in matches:
                    matches.append(kw)
        track_points = len(matches) * 18
        if track == item.default_track:
            track_points += 14
        if track_points > best_score:
            best_score = track_points
            best_track = track
            best_matches = matches

    geo_hit = any(sig in haystack for sig in GERMANY_GEO_SIGNALS) or item.trust_tier == "official"
    if geo_hit:
        best_score += 18
    else:
        best_score = max(0, best_score - 20)

    best_score += TRUST_TIER_BONUS.get(item.trust_tier, 5)
    clamped = max(0, min(100, best_score))
    return best_track, clamped, best_matches


def filter_and_deduplicate(
    raw_items: Iterable[RawItem],
    seen_urls: Optional[Set[str]] = None,
    seen_hashes: Optional[Set[str]] = None,
    min_score: int = 25,
) -> Tuple[List[FilteredItem], int, int]:
    """
    Run deterministic filtering & deduplication BEFORE AI summarization.
    Returns (kept_items, deduped_count, dropped_low_relevance_or_invalid_count).
    """
    url_set: Set[str] = set(seen_urls or set())
    hash_set: Set[str] = set(seen_hashes or set())
    kept: List[FilteredItem] = []
    deduped = 0
    dropped = 0

    for raw in raw_items:
        canonical = canonicalize_url(raw.provenance_url)
        if not canonical:
            dropped += 1
            continue

        content_hash = compute_content_hash(raw.title, raw.raw_excerpt)
        if canonical in url_set or content_hash in hash_set:
            deduped += 1
            continue

        track, score, matched = score_and_classify(raw)
        if score < min_score:
            dropped += 1
            continue

        url_set.add(canonical)
        hash_set.add(content_hash)
        item_id = hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]
        detected_lang = detect_language(f"{raw.title} {raw.raw_excerpt}", raw.original_language)

        kept.append(
            FilteredItem(
                item_id=item_id,
                canonical_url=canonical,
                provenance_url=raw.provenance_url.strip(),
                content_hash=content_hash,
                source_id=raw.source_id,
                source_name=raw.source_name,
                trust_tier=raw.trust_tier,
                track=track,
                original_language=detected_lang,
                title=raw.title.strip(),
                raw_excerpt=re.sub(r"\s+", " ", raw.raw_excerpt).strip()[:900],
                relevance_score=score,
                matched_keywords=matched,
                location=raw.location,
                organization=raw.organization,
                action_deadline=raw.action_deadline,
                published_at_utc=raw.published_at_utc,
            )
        )

    kept.sort(key=lambda item: (item.relevance_score, item.published_at_utc or ""), reverse=True)
    return kept, deduped, dropped
