"""CLI entrypoint for scheduled GitHub Actions or local dry-run execution."""

from __future__ import annotations

import argparse
import json
import os
import uuid
from pathlib import Path
from typing import Set

from .collectors import collect_all_free_sources
from .filters import filter_and_deduplicate
from .quota_guard import QuotaGuard, UnprocessedQueue
from .sinks import export_google_sheets, send_telegram_alerts, upsert_supabase, write_local_artifacts


def load_seen_state(path: Path) -> tuple[Set[str], Set[str]]:
    if path.exists():
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            return set(data.get("urls", [])), set(data.get("hashes", []))
        except (json.JSONDecodeError, OSError):
            pass
    return set(), set()


def save_seen_state(path: Path, urls: Set[str], hashes: Set[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps({"urls": sorted(urls)[-5000:], "hashes": sorted(hashes)[-5000:]}, indent=2),
        encoding="utf-8",
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Germany Intelligence Hub free-tier pipeline")
    parser.add_argument("--mode", choices=["live", "dry-run"], default="dry-run")
    parser.add_argument("--max-ai-items", type=int, default=12)
    parser.add_argument("--state-dir", default="state")
    parser.add_argument("--output-dir", default="sample_output")
    args = parser.parse_args()

    from .summarizer import summarize_batch

    run_id = f"run-{uuid.uuid4().hex[:10]}"
    state_dir = Path(args.state_dir)
    output_dir = Path(args.output_dir)

    seen_urls, seen_hashes = load_seen_state(state_dir / "seen_index.json")
    quota_guard = QuotaGuard(
        ledger_path=state_dir / "quota_ledger.json",
        max_daily_requests=int(os.getenv("MAX_DAILY_AI_REQUESTS", "40")),
        max_daily_tokens=int(os.getenv("MAX_DAILY_AI_TOKENS", "120000")),
        allow_paid_fallback=os.getenv("ALLOW_PAID_FALLBACK", "false").lower() == "true",
    )
    queue = UnprocessedQueue(queue_path=state_dir / "unprocessed_queue.json")

    raw_items, health_records = collect_all_free_sources(run_id)
    filtered_items, deduped_count, dropped_count = filter_and_deduplicate(
        raw_items, seen_urls=seen_urls, seen_hashes=seen_hashes, min_score=25
    )

    # Drain up to 5 previously queued items first when capacity exists
    requeued = queue.pop_batch(limit=5)
    combined = requeued + filtered_items

    # Update per-source kept counts on health records
    kept_by_source: dict[str, int] = {}
    for item in filtered_items:
        kept_by_source[item.source_id] = kept_by_source.get(item.source_id, 0) + 1
    for record in health_records:
        record.kept_count = kept_by_source.get(record.source_id, 0)
        record.deduped_count = max(0, record.fetched_count - record.kept_count)

    summarized = summarize_batch(
        combined,
        quota_guard=quota_guard,
        queue=queue,
        max_ai_items=args.max_ai_items,
        dry_run=(args.mode == "dry-run"),
    )

    for item in filtered_items:
        seen_urls.add(item.canonical_url)
        seen_hashes.add(item.content_hash)
    save_seen_state(state_dir / "seen_index.json", seen_urls, seen_hashes)

    artifacts = write_local_artifacts(output_dir, summarized, health_records)
    sheets_res = export_google_sheets(summarized, health_records) if args.mode == "live" else {"status": "dry_run"}
    supabase_res = upsert_supabase(summarized) if args.mode == "live" else {"status": "dry_run"}
    telegram_res = send_telegram_alerts(summarized) if args.mode == "live" else {"status": "dry_run"}

    summary = {
        "run_id": run_id,
        "mode": args.mode,
        "fetched_total": len(raw_items),
        "filtered_kept": len(filtered_items),
        "deduped": deduped_count,
        "dropped": dropped_count,
        "summarized_output": len(summarized),
        "remaining_queue": queue.size(),
        "quota_ledger": quota_guard.ledger,
        "artifacts": artifacts,
        "sinks": {
            "google_sheets": sheets_res,
            "supabase": supabase_res,
            "telegram": telegram_res,
        },
    }
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
