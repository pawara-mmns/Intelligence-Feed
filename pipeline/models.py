"""Structured data contracts for the Germany Intelligence Hub pipeline."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


VALID_TRACKS = (
    "jobs_it_cloud",
    "ausbildung",
    "visa_immigration",
    "au_pair",
    "german_learning",
)

VALID_TRUST_TIERS = ("official", "public_index", "community")


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


@dataclass
class RawItem:
    source_id: str
    source_name: str
    trust_tier: str
    title: str
    raw_excerpt: str
    provenance_url: str
    published_at_utc: Optional[str] = None
    default_track: Optional[str] = None
    original_language: str = "en"
    location: Optional[str] = None
    organization: Optional[str] = None
    action_deadline: Optional[str] = None
    metadata: Dict[str, Any] = field(default_factory=dict)


@dataclass
class FilteredItem:
    item_id: str
    canonical_url: str
    provenance_url: str
    content_hash: str
    source_id: str
    source_name: str
    trust_tier: str
    track: str
    original_language: str
    title: str
    raw_excerpt: str
    relevance_score: int
    matched_keywords: List[str]
    location: Optional[str] = None
    organization: Optional[str] = None
    action_deadline: Optional[str] = None
    published_at_utc: Optional[str] = None
    collected_at_utc: str = field(default_factory=utc_now_iso)


@dataclass
class SummarizedItem:
    item_id: str
    canonical_url: str
    provenance_url: str
    content_hash: str
    source_id: str
    source_name: str
    trust_tier: str
    track: str
    original_language: str
    title: str
    raw_excerpt: str
    relevance_score: int
    matched_keywords: List[str]
    summary_en: str
    summary_de: str
    summary_si: str
    key_takeaways: List[str] = field(default_factory=list)
    location: Optional[str] = None
    organization: Optional[str] = None
    action_deadline: Optional[str] = None
    ai_provider: str = "deterministic"
    ai_model: str = "none"
    processing_status: str = "deterministic_only"
    published_at_utc: Optional[str] = None
    collected_at_utc: str = field(default_factory=utc_now_iso)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    def to_sheet_row(self) -> List[Any]:
        return [
            self.item_id,
            self.collected_at_utc,
            self.published_at_utc or "",
            self.track,
            self.relevance_score,
            self.trust_tier,
            self.source_name,
            self.original_language,
            self.title,
            self.summary_en,
            self.summary_de,
            self.summary_si,
            self.location or "",
            self.action_deadline or "",
            self.provenance_url,
            self.ai_provider,
            self.processing_status,
        ]


@dataclass
class SourceHealthRecord:
    run_id: str
    source_id: str
    source_name: str
    adapter: str
    status: str  # ok | degraded | rate_limited | error | skipped
    http_status: Optional[int] = None
    latency_ms: int = 0
    fetched_count: int = 0
    kept_count: int = 0
    deduped_count: int = 0
    error_message: Optional[str] = None
    checked_at_utc: str = field(default_factory=utc_now_iso)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
