"""Free-only, allowlisted data collectors with safe retries, timeouts, and source health logging."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional, Tuple

from .models import RawItem, SourceHealthRecord


ALLOWED_HOSTS = frozenset(
    {
        "rest.arbeitsagentur.de",
        "www.bamf.de",
        "www.auswaertiges-amt.de",
        "rss.dw.com",
        "api.gdeltproject.org",
        "hn.algolia.com",
        "www.reddit.com",
    }
)

USER_AGENT = "GermanyIntelligenceHub/0.1 (+https://github.com/germany-intelligence-hub; free-tier-research)"


def validate_allowed_url(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_HOSTS:
        raise ValueError(f"Blocked non-allowlisted outbound URL: {url}")


def safe_http_get(
    url: str,
    headers: Optional[Dict[str, str]] = None,
    timeout: float = 10.0,
    max_retries: int = 2,
    backoff_seconds: float = 1.0,
    opener: Optional[Callable[..., Any]] = None,
) -> Tuple[int, str, int]:
    """
    Perform an HTTPS GET against strictly allowlisted hosts with exponential backoff retries.
    Does not retry 403/404; backs off cleanly on 429/5xx/timeouts.
    """
    validate_allowed_url(url)
    req_headers = {"User-Agent": USER_AGENT, "Accept": "application/json, application/xml, text/xml, */*"}
    if headers:
        req_headers.update(headers)

    fetch_fn = opener or urllib.request.urlopen
    start = time.monotonic()
    last_error: Optional[Exception] = None

    for attempt in range(max_retries + 1):
        try:
            req = urllib.request.Request(url, headers=req_headers, method="GET")
            with fetch_fn(req, timeout=timeout) as resp:
                status = getattr(resp, "status", 200)
                body = resp.read().decode("utf-8", errors="replace")
                latency_ms = int((time.monotonic() - start) * 1000)
                return status, body, latency_ms
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code in (400, 401, 403, 404):
                latency_ms = int((time.monotonic() - start) * 1000)
                return exc.code, "", latency_ms
            if attempt < max_retries:
                time.sleep(backoff_seconds * (2 ** attempt))
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            if attempt < max_retries:
                time.sleep(backoff_seconds * (2 ** attempt))

    latency_ms = int((time.monotonic() - start) * 1000)
    raise RuntimeError(f"HTTP fetch failed after {max_retries + 1} attempts ({latency_ms}ms): {last_error}")


def parse_rss_xml(
    xml_body: str,
    source_id: str,
    source_name: str,
    trust_tier: str,
    default_track: str,
    default_language: str = "de",
) -> List[RawItem]:
    """Parse standard RSS 2.0 or Atom feeds using Python stdlib ElementTree."""
    items: List[RawItem] = []
    if not xml_body.strip():
        return items
    root = ET.fromstring(xml_body)

    # RSS 2.0 <channel><item>
    for node in root.findall(".//item"):
        title = (node.findtext("title") or "").strip()
        link = (node.findtext("link") or "").strip()
        desc = (node.findtext("description") or "").strip()
        pub = (node.findtext("pubDate") or "").strip() or None
        if title and link:
            items.append(
                RawItem(
                    source_id=source_id,
                    source_name=source_name,
                    trust_tier=trust_tier,
                    title=title,
                    raw_excerpt=desc or title,
                    provenance_url=link,
                    published_at_utc=pub,
                    default_track=default_track,
                    original_language=default_language,
                )
            )

    # Atom <entry> (e.g., Reddit public RSS)
    atom_ns = {"atom": "http://www.w3.org/2005/Atom"}
    for entry in root.findall(".//atom:entry", atom_ns):
        title = (entry.findtext("atom:title", default="", namespaces=atom_ns) or "").strip()
        link_el = entry.find("atom:link", atom_ns)
        link = (link_el.attrib.get("href") if link_el is not None else "") or ""
        summary = (
            entry.findtext("atom:summary", default="", namespaces=atom_ns)
            or entry.findtext("atom:content", default="", namespaces=atom_ns)
            or ""
        ).strip()
        updated = (entry.findtext("atom:updated", default="", namespaces=atom_ns) or "").strip() or None
        if title and link:
            items.append(
                RawItem(
                    source_id=source_id,
                    source_name=source_name,
                    trust_tier=trust_tier,
                    title=title,
                    raw_excerpt=summary or title,
                    provenance_url=link,
                    published_at_utc=updated,
                    default_track=default_track,
                    original_language=default_language,
                )
            )
    return items


def collect_arbeitsagentur(run_id: str) -> Tuple[List[RawItem], SourceHealthRecord]:
    """Collect Germany IT/Cloud/Data Center, Ausbildung, and Au Pair listings from Bundesagentur für Arbeit."""
    queries = [
        ("Network Engineer", "jobs_it_cloud", "1"),
        ("Data Center Engineer", "jobs_it_cloud", "1"),
        ("Cloud Engineer", "jobs_it_cloud", "1"),
        ("Fachinformatiker Systemintegration", "ausbildung", "4"),
    ]
    base_url = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/app/jobs"
    headers = {"X-API-Key": "jobboerse-jobsuche"}
    collected: List[RawItem] = []
    total_latency = 0
    last_status = 200
    errors: List[str] = []

    for was, track, angebotsart in queries:
        qs = urllib.parse.urlencode(
            {"was": was, "angebotsart": angebotsart, "size": 6, "page": 1, "veroeffentlichtseit": 14}
        )
        url = f"{base_url}?{qs}"
        try:
            status, body, latency = safe_http_get(url, headers=headers)
            total_latency += latency
            last_status = status
            if status != 200:
                errors.append(f"{was}: HTTP {status}")
                continue
            payload = json.loads(body)
            for job in payload.get("stellenangebote", []):
                refnr = job.get("refnr") or job.get("hashId") or ""
                title = job.get("titel") or job.get("beruf") or was
                employer = job.get("arbeitgeber") or "German Employer"
                ort = (job.get("arbeitsort") or {}).get("ort") or "Germany"
                region = (job.get("arbeitsort") or {}).get("region") or ""
                location = f"{ort}, {region}".strip(", ")
                prov_url = (
                    job.get("externeUrl")
                    or (f"https://www.arbeitsagentur.de/jobsuche/jobdetail/{refnr}" if refnr else "")
                )
                if not prov_url:
                    continue
                excerpt = f"{title} at {employer} in {location}. Category: {job.get('beruf', was)}."
                collected.append(
                    RawItem(
                        source_id="arbeitsagentur_jobs",
                        source_name="Bundesagentur für Arbeit Jobsuche",
                        trust_tier="official",
                        title=title,
                        raw_excerpt=excerpt,
                        provenance_url=prov_url,
                        published_at_utc=job.get("aktuelleVeroeffentlichungsdatum"),
                        default_track=track,
                        original_language="de",
                        location=location,
                        organization=employer,
                    )
                )
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{was}: {exc}")

    health_status = "ok" if collected and not errors else ("degraded" if collected else "error")
    health = SourceHealthRecord(
        run_id=run_id,
        source_id="arbeitsagentur_jobs",
        source_name="Bundesagentur für Arbeit Jobsuche",
        adapter="arbeitsagentur",
        status=health_status,
        http_status=last_status,
        latency_ms=total_latency,
        fetched_count=len(collected),
        error_message="; ".join(errors)[:240] if errors else None,
    )
    return collected, health


def collect_rss_source(
    run_id: str,
    source_id: str,
    source_name: str,
    urls: List[str],
    trust_tier: str,
    default_track: str,
    default_language: str = "de",
    adapter: str = "rss",
) -> Tuple[List[RawItem], SourceHealthRecord]:
    collected: List[RawItem] = []
    total_latency = 0
    last_status: Optional[int] = None
    errors: List[str] = []

    for url in urls:
        try:
            status, body, latency = safe_http_get(url)
            total_latency += latency
            last_status = status
            if status in (429, 403):
                errors.append(f"HTTP {status} from {urllib.parse.urlparse(url).hostname}")
                continue
            if status != 200:
                errors.append(f"HTTP {status}")
                continue
            parsed = parse_rss_xml(
                body,
                source_id=source_id,
                source_name=source_name,
                trust_tier=trust_tier,
                default_track=default_track,
                default_language=default_language,
            )
            collected.extend(parsed[:8])
        except Exception as exc:  # noqa: BLE001
            errors.append(str(exc))

    if collected and not errors:
        status_label = "ok"
    elif last_status in (429, 403) and not collected:
        status_label = "rate_limited"
    elif collected:
        status_label = "degraded"
    else:
        status_label = "error"

    return collected, SourceHealthRecord(
        run_id=run_id,
        source_id=source_id,
        source_name=source_name,
        adapter=adapter,
        status=status_label,
        http_status=last_status,
        latency_ms=total_latency,
        fetched_count=len(collected),
        error_message="; ".join(errors)[:240] if errors else None,
    )


def collect_gdelt_germany(run_id: str) -> Tuple[List[RawItem], SourceHealthRecord]:
    """Query free, keyless GDELT Doc API v2 ArtList JSON for Germany visa & data center signals."""
    endpoint = "https://api.gdeltproject.org/api/v2/doc/doc"
    queries = [
        ('(Germany OR Deutschland) ("Blue Card" OR Chancenkarte OR Ausbildung OR "skilled worker visa")', "visa_immigration"),
        ('(Germany OR Frankfurt OR Berlin) ("data center" OR "cloud infrastructure" OR "network engineer")', "jobs_it_cloud"),
    ]
    collected: List[RawItem] = []
    total_latency = 0
    last_status = 200
    errors: List[str] = []

    for query_text, track in queries:
        qs = urllib.parse.urlencode(
            {
                "query": query_text,
                "mode": "ArtList",
                "format": "json",
                "timespan": "7d",
                "sort": "DateDesc",
                "maxrecords": 8,
            }
        )
        try:
            status, body, latency = safe_http_get(f"{endpoint}?{qs}")
            total_latency += latency
            last_status = status
            if status != 200:
                errors.append(f"HTTP {status}")
                continue
            payload = json.loads(body)
            for art in payload.get("articles", []):
                url = art.get("url") or ""
                title = art.get("title") or ""
                if not url or not title:
                    continue
                domain = art.get("domain") or "GDELT"
                seen_date = art.get("seendate")
                iso_date = None
                if seen_date and len(seen_date) >= 15:
                    try:
                        dt = datetime.strptime(seen_date[:15], "%Y%m%dT%H%M%S").replace(tzinfo=timezone.utc)
                        iso_date = dt.isoformat().replace("+00:00", "Z")
                    except ValueError:
                        iso_date = seen_date
                collected.append(
                    RawItem(
                        source_id="gdelt_germany_doc",
                        source_name=f"GDELT ({domain})",
                        trust_tier="public_index",
                        title=title,
                        raw_excerpt=f"Indexed via GDELT Doc API from {domain} ({art.get('language', 'English')}). {title}",
                        provenance_url=url,
                        published_at_utc=iso_date,
                        default_track=track,
                        original_language="de" if art.get("language") == "German" else "en",
                        location="Germany",
                        organization=domain,
                    )
                )
        except Exception as exc:  # noqa: BLE001
            errors.append(str(exc))

    health_status = "ok" if collected and not errors else ("degraded" if collected else "error")
    return collected, SourceHealthRecord(
        run_id=run_id,
        source_id="gdelt_germany_doc",
        source_name="GDELT Doc API v2",
        adapter="gdelt",
        status=health_status,
        http_status=last_status,
        latency_ms=total_latency,
        fetched_count=len(collected),
        error_message="; ".join(errors)[:240] if errors else None,
    )


def collect_hn_last30days_free(run_id: str) -> Tuple[List[RawItem], SourceHealthRecord]:
    """Permitted free-mode community collector aligned with mvanhorn/last30days-skill (Hacker News Algolia)."""
    endpoint = "https://hn.algolia.com/api/v1/search_by_date"
    thirty_days_ago = int(time.time()) - 30 * 86400
    queries = [
        ("Germany visa Blue Card Chancenkarte", "visa_immigration"),
        ("Germany data center Frankfurt cloud network", "jobs_it_cloud"),
    ]
    collected: List[RawItem] = []
    total_latency = 0
    last_status = 200
    errors: List[str] = []

    for q, track in queries:
        qs = urllib.parse.urlencode(
            {
                "query": q,
                "tags": "story",
                "numericFilters": f"created_at_i>{thirty_days_ago}",
                "hitsPerPage": 6,
            }
        )
        try:
            status, body, latency = safe_http_get(f"{endpoint}?{qs}")
            total_latency += latency
            last_status = status
            if status != 200:
                errors.append(f"HTTP {status}")
                continue
            payload = json.loads(body)
            for hit in payload.get("hits", []):
                title = hit.get("title") or ""
                object_id = hit.get("objectID") or ""
                url = hit.get("url") or (f"https://news.ycombinator.com/item?id={object_id}" if object_id else "")
                if not title or not url:
                    continue
                points = hit.get("points") or 0
                comments = hit.get("num_comments") or 0
                collected.append(
                    RawItem(
                        source_id="last30days_hn_algolia",
                        source_name="Hacker News (last30days free mode)",
                        trust_tier="community",
                        title=title,
                        raw_excerpt=f"Community signal ({points} pts, {comments} comments): {title}",
                        provenance_url=url,
                        published_at_utc=hit.get("created_at"),
                        default_track=track,
                        original_language="en",
                        location="Germany",
                        organization="Hacker News",
                    )
                )
        except Exception as exc:  # noqa: BLE001
            errors.append(str(exc))

    health_status = "ok" if collected and not errors else ("degraded" if collected else "error")
    return collected, SourceHealthRecord(
        run_id=run_id,
        source_id="last30days_hn_algolia",
        source_name="Hacker News Algolia (last30days free)",
        adapter="hn_algolia",
        status=health_status,
        http_status=last_status,
        latency_ms=total_latency,
        fetched_count=len(collected),
        error_message="; ".join(errors)[:240] if errors else None,
    )


def collect_all_free_sources(run_id: str) -> Tuple[List[RawItem], List[SourceHealthRecord]]:
    """Run all configured free-only Germany source collectors and record individual health telemetry."""
    all_items: List[RawItem] = []
    health_records: List[SourceHealthRecord] = []

    jobs_items, jobs_health = collect_arbeitsagentur(run_id)
    all_items.extend(jobs_items)
    health_records.append(jobs_health)

    bamf_items, bamf_health = collect_rss_source(
        run_id=run_id,
        source_id="bamf_press_rss",
        source_name="BAMF Official Press Releases RSS",
        urls=["https://www.bamf.de/SiteGlobals/Functions/RSS/DE/Feed/RSSNewsfeed_Pressemitteilungen.xml?nn=282672"],
        trust_tier="official",
        default_track="visa_immigration",
        default_language="de",
    )
    all_items.extend(bamf_items)
    health_records.append(bamf_health)

    dw_items, dw_health = collect_rss_source(
        run_id=run_id,
        source_id="dw_learn_german_rss",
        source_name="Deutsche Welle Learn German RSS",
        urls=[
            "https://rss.dw.com/xml/DKpodcast_topthemamitvokabeln_de",
            "https://rss.dw.com/xml/DKpodcast_lgn_de",
        ],
        trust_tier="official",
        default_track="german_learning",
        default_language="de",
    )
    all_items.extend(dw_items)
    health_records.append(dw_health)

    gdelt_items, gdelt_health = collect_gdelt_germany(run_id)
    all_items.extend(gdelt_items)
    health_records.append(gdelt_health)

    hn_items, hn_health = collect_hn_last30days_free(run_id)
    all_items.extend(hn_items)
    health_records.append(hn_health)

    reddit_items, reddit_health = collect_rss_source(
        run_id=run_id,
        source_id="last30days_reddit_rss",
        source_name="Reddit Public RSS (last30days free subset)",
        urls=[
            "https://www.reddit.com/r/germany/new/.rss",
            "https://www.reddit.com/r/de_EDV/new/.rss",
        ],
        trust_tier="community",
        default_track="visa_immigration",
        default_language="en",
        adapter="reddit_rss",
    )
    all_items.extend(reddit_items)
    health_records.append(reddit_health)

    return all_items, health_records
