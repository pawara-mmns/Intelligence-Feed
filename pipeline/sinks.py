"""Output sinks: local JSON/CSV artifacts, optional Google Sheets, optional Supabase, optional Telegram alerts."""

from __future__ import annotations

import base64
import csv
import json
import os
import urllib.request
from pathlib import Path
from typing import Any, Dict, List

from .models import SourceHealthRecord, SummarizedItem


SHEET_COLUMNS = [
    "item_id",
    "collected_at_utc",
    "published_at_utc",
    "track",
    "relevance_score",
    "trust_tier",
    "source_name",
    "original_language",
    "title",
    "summary_en",
    "summary_de",
    "summary_si",
    "location",
    "action_deadline",
    "provenance_url",
    "ai_provider",
    "processing_status",
]


def write_local_artifacts(
    output_dir: Path,
    items: List[SummarizedItem],
    health: List[SourceHealthRecord],
) -> Dict[str, str]:
    output_dir.mkdir(parents=True, exist_ok=True)
    json_path = output_dir / "germany_intel_latest.json"
    csv_path = output_dir / "germany_intel_sheet.csv"
    health_path = output_dir / "source_health_latest.json"

    json_path.write_text(
        json.dumps([item.to_dict() for item in items], indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    health_path.write_text(
        json.dumps([h.to_dict() for h in health], indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow(SHEET_COLUMNS)
        for item in items:
            writer.writerow(item.to_sheet_row())

    return {
        "json": str(json_path),
        "csv": str(csv_path),
        "health": str(health_path),
    }


def export_google_sheets(items: List[SummarizedItem], health: List[SourceHealthRecord]) -> Dict[str, Any]:
    """Append rows to Google Sheets when service account secrets are configured."""
    spreadsheet_id = os.getenv("GOOGLE_SHEETS_SPREADSHEET_ID", "").strip()
    sa_b64 = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON_B64", "").strip()
    if not spreadsheet_id or not sa_b64:
        return {"status": "skipped", "reason": "Google Sheets secrets not configured."}

    try:
        import gspread  # type: ignore
        from google.oauth2.service_account import Credentials  # type: ignore

        creds_dict = json.loads(base64.b64decode(sa_b64).decode("utf-8"))
        creds = Credentials.from_service_account_info(
            creds_dict,
            scopes=["https://www.googleapis.com/auth/spreadsheets"],
        )
        client = gspread.authorize(creds)
        sheet = client.open_by_key(spreadsheet_id)

        feed_tab = os.getenv("GOOGLE_SHEETS_TAB_NAME", "Germany_Intel_Feed")
        try:
            ws = sheet.worksheet(feed_tab)
        except gspread.WorksheetNotFound:
            ws = sheet.add_worksheet(title=feed_tab, rows=1000, cols=len(SHEET_COLUMNS))
            ws.append_row(SHEET_COLUMNS)

        existing_ids = set(ws.col_values(1)[1:])
        new_rows = [item.to_sheet_row() for item in items if item.item_id not in existing_ids]
        if new_rows:
            ws.append_rows(new_rows, value_input_option="USER_ENTERED")

        health_tab = os.getenv("GOOGLE_SHEETS_HEALTH_TAB", "Source_Health")
        try:
            hws = sheet.worksheet(health_tab)
        except gspread.WorksheetNotFound:
            hws = sheet.add_worksheet(title=health_tab, rows=500, cols=10)
            hws.append_row(
                ["run_id", "checked_at_utc", "source_id", "status", "http_status", "latency_ms", "fetched", "kept", "deduped", "error"]
            )
        hws.append_rows(
            [
                [
                    h.run_id,
                    h.checked_at_utc,
                    h.source_id,
                    h.status,
                    h.http_status or "",
                    h.latency_ms,
                    h.fetched_count,
                    h.kept_count,
                    h.deduped_count,
                    h.error_message or "",
                ]
                for h in health
            ],
            value_input_option="USER_ENTERED",
        )
        return {"status": "ok", "rows_appended": len(new_rows)}
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "reason": str(exc)}


def upsert_supabase(items: List[SummarizedItem]) -> Dict[str, Any]:
    """Optional free-tier Supabase REST upsert (500 MB free Postgres)."""
    supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not supabase_url or not service_key:
        return {"status": "skipped", "reason": "Supabase secrets not configured."}

    endpoint = f"{supabase_url}/rest/v1/intel_items?on_conflict=canonical_url"
    payload = [item.to_dict() for item in items]
    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return {"status": "ok", "http_status": resp.status, "upserted": len(payload)}
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "reason": str(exc)}


def send_telegram_alerts(items: List[SummarizedItem]) -> Dict[str, Any]:
    """Optional free Telegram Bot alerts for high-priority official/job items."""
    bot_token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.getenv("TELEGRAM_CHAT_ID", "").strip()
    min_score = int(os.getenv("TELEGRAM_MIN_PRIORITY_SCORE", "80"))
    if not bot_token or not chat_id:
        return {"status": "skipped", "reason": "Telegram secrets not configured."}

    urgent = [item for item in items if item.relevance_score >= min_score][:5]
    if not urgent:
        return {"status": "ok", "sent": 0}

    lines = ["Germany Intelligence Hub - High Priority Updates"]
    for item in urgent:
        lines.append(f"\n[{item.track}] ({item.relevance_score}) {item.title}\nEN: {item.summary_en}\nSI: {item.summary_si}\nSource: {item.provenance_url}")

    endpoint = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    payload = {"chat_id": chat_id, "text": "\n".join(lines)[:4000], "disable_web_page_preview": True}
    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return {"status": "ok", "http_status": resp.status, "sent": len(urgent)}
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "reason": str(exc)}
