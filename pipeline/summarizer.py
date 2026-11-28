"""Gemini free-tier primary summarizer with verified-free fallbacks and overflow queueing."""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional, Tuple

from .models import FilteredItem, SummarizedItem
from .quota_guard import QuotaGuard, UnprocessedQueue


SYSTEM_PROMPT = (
    "You are an analyst for the Germany Intelligence Hub covering Germany IT/Networking/Cloud/Data Center jobs, "
    "Ausbildung, Visa/Immigration (Chancenkarte, EU Blue Card), Au Pair, and German language learning. "
    "Return strictly valid JSON with keys: summary_en (2 crisp sentences), summary_de (2 crisp German sentences), "
    "summary_si (2 natural Sinhala sentences in Unicode), key_takeaways (array of 2-3 short strings), "
    "and action_deadline (string or null). Never invent facts beyond the source snippet."
)


def _extract_json_block(text: str) -> Dict[str, Any]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        cleaned = "\n".join(line for line in lines if not line.strip().startswith("```"))
    return json.loads(cleaned)


def _call_gemini_rest(api_key: str, model: str, prompt: str) -> Tuple[Dict[str, Any], int]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json"},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    tokens = data.get("usageMetadata", {}).get("totalTokenCount", 1200)
    return _extract_json_block(text), int(tokens)


def _call_openai_compat(url: str, api_key: str, model: str, prompt: str, extra_headers: Optional[Dict[str, str]] = None) -> Tuple[Dict[str, Any], int]:
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}",
    }
    if extra_headers:
        headers.update(extra_headers)
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        "response_format": {"type": "json_object"},
    }
    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    text = data["choices"][0]["message"]["content"]
    tokens = data.get("usage", {}).get("total_tokens", 1200)
    return _extract_json_block(text), int(tokens)


def _deterministic_placeholder(item: FilteredItem, status: str) -> SummarizedItem:
    return SummarizedItem(
        item_id=item.item_id,
        canonical_url=item.canonical_url,
        provenance_url=item.provenance_url,
        content_hash=item.content_hash,
        source_id=item.source_id,
        source_name=item.source_name,
        trust_tier=item.trust_tier,
        track=item.track,
        original_language=item.original_language,
        title=item.title,
        raw_excerpt=item.raw_excerpt,
        relevance_score=item.relevance_score,
        matched_keywords=item.matched_keywords,
        summary_en=f"[Pending AI summary] {item.title} — {item.raw_excerpt[:180]}",
        summary_de=f"[KI-Zusammenfassung ausstehend] {item.title} — Quelle: {item.source_name}.",
        summary_si=f"[AI සාරාංශය පොරොත්තුවෙන්] {item.title} — මූලාශ්‍රය: {item.source_name}.",
        key_takeaways=[f"Track: {item.track}", f"Matched: {', '.join(item.matched_keywords[:4]) or 'official source'}"],
        location=item.location,
        organization=item.organization,
        action_deadline=item.action_deadline,
        ai_provider="none",
        ai_model="none",
        processing_status=status,
        published_at_utc=item.published_at_utc,
        collected_at_utc=item.collected_at_utc,
    )


def summarize_batch(
    items: List[FilteredItem],
    quota_guard: QuotaGuard,
    queue: UnprocessedQueue,
    max_ai_items: int = 12,
    dry_run: bool = False,
) -> List[SummarizedItem]:
    """Summarize filtered items using Gemini primary + optional verified-free fallbacks, queueing overflow."""
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    groq_model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant").strip()
    openrouter_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    openrouter_model = os.getenv("OPENROUTER_MODEL", "meta-llama/llama-3.3-70b-instruct:free").strip()

    provider_chain: List[Tuple[str, str, str]] = []
    if gemini_key:
        provider_chain.append(("gemini", gemini_model, gemini_key))
    if groq_key:
        provider_chain.append(("groq", groq_model, groq_key))
    if openrouter_key:
        provider_chain.append(("openrouter", openrouter_model, openrouter_key))

    results: List[SummarizedItem] = []
    ai_processed_this_run = 0

    for item in items:
        if dry_run or not provider_chain:
            if not dry_run and not provider_chain:
                queue.enqueue(item, "No free-tier AI API key configured")
            results.append(_deterministic_placeholder(item, "deterministic_only" if dry_run else "queued_quota"))
            continue

        if ai_processed_this_run >= max_ai_items:
            queue.enqueue(item, f"Per-run AI cap reached ({max_ai_items} items)")
            quota_guard.record_overflow(1)
            results.append(_deterministic_placeholder(item, "queued_quota"))
            continue

        prompt = (
            f"Track: {item.track}\nSource: {item.source_name} ({item.trust_tier})\n"
            f"Location: {item.location or 'Germany'}\nTitle: {item.title}\n"
            f"Excerpt: {item.raw_excerpt}\nProvenance URL: {item.provenance_url}"
        )

        summarized_ok = False
        last_reason = "No permitted free provider available"

        for provider, model, key in provider_chain:
            permitted, reason = quota_guard.can_consume(provider, model, estimated_tokens=1500)
            if not permitted:
                last_reason = reason
                continue
            try:
                if provider == "gemini":
                    parsed, tokens = _call_gemini_rest(key, model, prompt)
                elif provider == "groq":
                    parsed, tokens = _call_openai_compat(
                        "https://api.groq.com/openai/v1/chat/completions", key, model, prompt
                    )
                else:
                    parsed, tokens = _call_openai_compat(
                        "https://openrouter.ai/api/v1/chat/completions",
                        key,
                        model,
                        prompt,
                        extra_headers={"HTTP-Referer": "https://github.com/germany-intelligence-hub"},
                    )
                quota_guard.record_usage(provider, tokens)
                ai_processed_this_run += 1
                results.append(
                    SummarizedItem(
                        item_id=item.item_id,
                        canonical_url=item.canonical_url,
                        provenance_url=item.provenance_url,
                        content_hash=item.content_hash,
                        source_id=item.source_id,
                        source_name=item.source_name,
                        trust_tier=item.trust_tier,
                        track=item.track,
                        original_language=item.original_language,
                        title=item.title,
                        raw_excerpt=item.raw_excerpt,
                        relevance_score=item.relevance_score,
                        matched_keywords=item.matched_keywords,
                        summary_en=str(parsed.get("summary_en") or item.title),
                        summary_de=str(parsed.get("summary_de") or item.title),
                        summary_si=str(parsed.get("summary_si") or item.title),
                        key_takeaways=[str(x) for x in parsed.get("key_takeaways", [])][:4],
                        location=item.location,
                        organization=item.organization,
                        action_deadline=parsed.get("action_deadline") or item.action_deadline,
                        ai_provider=provider,
                        ai_model=model,
                        processing_status="summarized",
                        published_at_utc=item.published_at_utc,
                        collected_at_utc=item.collected_at_utc,
                    )
                )
                summarized_ok = True
                break
            except Exception as exc:  # noqa: BLE001
                last_reason = f"{provider} error: {exc}"
                continue

        if not summarized_ok:
            queue.enqueue(item, last_reason)
            quota_guard.record_overflow(1)
            results.append(_deterministic_placeholder(item, "queued_quota"))

    return results
