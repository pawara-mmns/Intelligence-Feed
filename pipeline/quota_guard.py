"""Hard free-tier quota/billing guardrails and persistent queue for unprocessed items."""

from __future__ import annotations

import json
from dataclasses import asdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .models import FilteredItem, utc_now_iso


VERIFIED_FREE_MODELS: Dict[str, Tuple[str, ...]] = {
    "gemini": (
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-4-hydrogen",
        "gemini-3.1-flash-lite",
    ),
    "groq": (
        "llama-3.1-8b-instant",
        "qwen/qwen3-32b",
    ),
    "openrouter": (
        "meta-llama/llama-3.3-70b-instruct:free",
        "google/gemma-3-27b-it:free",
    ),
    "cloudflare": (
        "@cf/meta/llama-3.1-8b-instruct-fast",
    ),
}

PROVIDER_DAILY_CAPS: Dict[str, int] = {
    "gemini": 40,
    "groq": 200,
    "openrouter": 40,  # Safety margin under 50 RPD for uncredited free accounts
    "cloudflare": 80,  # Conservative safety margin under 10,000 Neurons/day
}


def today_utc_str() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


class QuotaGuard:
    """Enforces hard zero-billing daily request/token caps and verified-free model allowlists."""

    def __init__(
        self,
        ledger_path: Path,
        max_daily_requests: int = 40,
        max_daily_tokens: int = 120000,
        allow_paid_fallback: bool = False,
    ) -> None:
        self.ledger_path = ledger_path
        self.max_daily_requests = max(1, max_daily_requests)
        self.max_daily_tokens = max(1000, max_daily_tokens)
        self.allow_paid_fallback = allow_paid_fallback
        self.ledger: Dict[str, Any] = self._load()

    def _load(self) -> Dict[str, Any]:
        today = today_utc_str()
        if self.ledger_path.exists():
            try:
                data = json.loads(self.ledger_path.read_text(encoding="utf-8"))
                if data.get("usage_date") == today:
                    return data
            except (json.JSONDecodeError, OSError):
                pass
        return {
            "usage_date": today,
            "total_requests": 0,
            "total_tokens": 0,
            "queued_overflow": 0,
            "providers": {},
            "updated_at_utc": utc_now_iso(),
        }

    def save(self) -> None:
        self.ledger["updated_at_utc"] = utc_now_iso()
        self.ledger_path.parent.mkdir(parents=True, exist_ok=True)
        self.ledger_path.write_text(json.dumps(self.ledger, indent=2), encoding="utf-8")

    def is_model_permitted(self, provider: str, model: str) -> Tuple[bool, str]:
        """Verify provider + model is strictly verified-free when allow_paid_fallback is False."""
        if provider not in VERIFIED_FREE_MODELS:
            return False, f"Provider '{provider}' is not in the verified-free allowlist."
        if provider == "openrouter" and not model.endswith(":free") and not self.allow_paid_fallback:
            return False, f"OpenRouter model '{model}' blocked: must end with ':free' to guarantee zero billing."
        if not self.allow_paid_fallback and model not in VERIFIED_FREE_MODELS[provider]:
            return (
                False,
                f"Model '{model}' blocked for provider '{provider}': not in verified-free allowlist.",
            )
        return True, "ok"

    def can_consume(self, provider: str, model: str, estimated_tokens: int = 1500) -> Tuple[bool, str]:
        allowed, reason = self.is_model_permitted(provider, model)
        if not allowed:
            return False, reason

        if self.ledger["total_requests"] + 1 > self.max_daily_requests:
            return False, f"Global daily request cap reached ({self.max_daily_requests} RPD)."
        if self.ledger["total_tokens"] + estimated_tokens > self.max_daily_tokens:
            return False, f"Global daily token cap reached ({self.max_daily_tokens} TPD)."

        provider_state = self.ledger["providers"].get(provider, {"requests": 0, "tokens": 0})
        provider_cap = PROVIDER_DAILY_CAPS.get(provider, 40)
        if provider_state["requests"] + 1 > provider_cap:
            return False, f"Provider '{provider}' daily cap reached ({provider_cap} RPD)."

        return True, "ok"

    def record_usage(self, provider: str, tokens_used: int) -> None:
        self.ledger["total_requests"] += 1
        self.ledger["total_tokens"] += max(0, int(tokens_used))
        p_state = self.ledger["providers"].setdefault(provider, {"requests": 0, "tokens": 0})
        p_state["requests"] += 1
        p_state["tokens"] += max(0, int(tokens_used))
        self.save()

    def record_overflow(self, count: int = 1) -> None:
        self.ledger["queued_overflow"] += max(0, count)
        self.save()


class UnprocessedQueue:
    """Durable FIFO JSON queue holding filtered items deferred due to AI quota limits or provider downtime."""

    def __init__(self, queue_path: Path, max_size: int = 200) -> None:
        self.queue_path = queue_path
        self.max_size = max_size
        self.entries: List[Dict[str, Any]] = self._load()

    def _load(self) -> List[Dict[str, Any]]:
        if self.queue_path.exists():
            try:
                data = json.loads(self.queue_path.read_text(encoding="utf-8"))
                if isinstance(data, list):
                    return data
            except (json.JSONDecodeError, OSError):
                pass
        return []

    def save(self) -> None:
        self.queue_path.parent.mkdir(parents=True, exist_ok=True)
        self.queue_path.write_text(json.dumps(self.entries[: self.max_size], indent=2, ensure_ascii=False), encoding="utf-8")

    def enqueue(self, item: FilteredItem, reason: str) -> None:
        existing_ids = {entry["item"]["item_id"] for entry in self.entries if "item" in entry}
        if item.item_id in existing_ids:
            return
        self.entries.append(
            {
                "item": asdict(item),
                "reason": reason,
                "attempts": 0,
                "enqueued_at_utc": utc_now_iso(),
            }
        )
        self.save()

    def pop_batch(self, limit: int) -> List[FilteredItem]:
        batch = self.entries[:limit]
        self.entries = self.entries[limit:]
        self.save()
        result: List[FilteredItem] = []
        for entry in batch:
            payload = entry.get("item", {})
            try:
                result.append(FilteredItem(**payload))
            except TypeError:
                continue
        return result

    def size(self) -> int:
        return len(self.entries)
