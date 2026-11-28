# Germany Intelligence Hub (Free-Tier Cloud MVP)

Automated, zero-billing intelligence pipeline and interactive operations workbench focused on **Germany**:

1. **Jobs (Networking, Cloud & Data Center)** — Frankfurt, Berlin, Munich, Hamburg infrastructure roles
2. **Ausbildung & Dual Training** — *Fachinformatiker für Systemintegration*, *Elektroniker*, *Pflegefachmann*
3. **Visa & Immigration** — *Chancenkarte* (Opportunity Card), EU Blue Card, *Fachkräfteeinwanderungsgesetz*, ZAB/anabin recognition
4. **Au Pair Germany** — Host family rules, RAL standards, pocket money, language-course subsidies
5. **German Learning (A1–C1)** — Deutsche Welle *Top-Thema* & *Langsam gesprochene Nachrichten*, Goethe/telc milestones

Supports **English (`en`)**, **Deutsch (`de`)**, and **සිංහල (`si`)** queries and trilingual summaries.

---

## Architecture (No Local LLM, No GPU, Zero Paid Services)

```text
GitHub Actions (cron: every 6h)
  ├── Free-Only Collectors (strict HTTPS allowlist + retries + source health)
  │     ├── Bundesagentur für Arbeit Jobsuche Public API (official)
  │     ├── BAMF Official Press Releases RSS (official)
  │     ├── Deutsche Welle Learn German RSS (official)
  │     ├── GDELT Doc API v2 ArtList JSON (keyless public index)
  │     └── last30days-skill Free Subset: HN Algolia API + best-effort Reddit RSS
  ├── Deterministic Filter & Deduplication BEFORE AI
  │     ├── URL canonicalization (strips UTM/tracking params, blocks non-HTTPS)
  │     ├── SHA-256 content-hash deduplication
  │     └── EN/DE/SI keyword scoring (0–100) + track classifier
  ├── Hard Quota & Billing Guard + Unprocessed Queue
  │     ├── Primary: Gemini Free Tier (gemini-2.5-flash / gemini-4-hydrogen)
  │     ├── Optional Verified-Free Fallbacks: Groq / OpenRouter (:free only) / Cloudflare Workers AI (<=10k Neurons/day)
  │     ├── Hard blocks any paid model when ALLOW_PAID_FALLBACK=false
  │     └── Excess items persist in state/unprocessed_queue.json for next scheduled run
  └── Reporting & Optional Sinks
        ├── Local JSON + Google-Sheets-ready CSV artifacts (always generated)
        ├── Google Sheets Reporting (optional Service Account)
        ├── Supabase Free Tier PostgreSQL (optional 500 MB schema included)
        └── Telegram Bot High-Priority Alerts (optional)
```

---

## Upstream Verification & `last30days-skill` Audit

We verified upstream documentation and access restrictions for [`mvanhorn/last30days-skill`](https://github.com/mvanhorn/last30days-skill) and German public sources:

| Source | Status in MVP | Free Access Verification & Limits |
| :--- | :--- | :--- |
| **Bundesagentur für Arbeit Jobsuche API** | **Integrated (Official)** | Public backend (`rest.arbeitsagentur.de`) with public client header `X-API-Key: jobboerse-jobsuche`. Unofficial developer surface; adapter handles schema/HTTP errors safely. |
| **BAMF / Auswärtiges Amt / DW RSS** | **Integrated (Official)** | Public XML/RSS feeds (`bamf.de`, `rss.dw.com`, `auswaertiges-amt.de`), zero key required. |
| **GDELT Doc API v2 (`ArtList` JSON)** | **Integrated (Public Index)** | Completely free, no API key, capped at 250 records/query. |
| **Hacker News Algolia API** (`last30days-skill` free mode) | **Integrated (Community)** | Public keyless JSON API (`hn.algolia.com/api/v1/search_by_date`), filtered to last 30 days. |
| **Reddit Public RSS** (`last30days-skill` free subset) | **Integrated (Best-Effort)** | Uses public `.rss` feeds (`r/germany`, `r/de_EDV`). Shared GitHub Actions IPs frequently receive HTTP `429`/`403`; adapter logs `rate_limited` in Source Health and never bypasses blocks. |
| **X (Twitter) / TikTok / Instagram / LinkedIn** | **Excluded** | `last30days-skill` requires personal browser cookies, paid xAI keys, or third-party scraping services (`ScrapeCreators`). Excluded to stay 100% free and terms-compliant. |

---

## Verified Free AI Tier Limits & Guardrails

- **Gemini Free Tier (Primary):** Configured with hard daily guardrails (`MAX_DAILY_AI_REQUESTS=40`, `MAX_DAILY_AI_TOKENS=120000`).
- **Groq Free Tier (Optional Fallback):** Free LPU catalog (30 RPM / 1,000 RPD / 200k TPD); capped conservatively at 200 RPD in `pipeline/quota_guard.py`.
- **OpenRouter `:free` Models (Optional Fallback):** 20 RPM / 50 RPD on accounts with $0 spend. Guard enforces `:free` model suffix strictly.
- **Cloudflare Workers AI (Optional Fallback):** 10,000 free Neurons/day resetting at 00:00 UTC; hard stop prevents paid overage.
- **Zero-Billing Guarantee:** `ALLOW_PAID_FALLBACK="false"` rejects non-allowlisted models and queues remaining items into `state/unprocessed_queue.json`.

---

## Deployment & Credential Setup (GitHub Actions + Optional Sinks)

### 1. Local Verification
```bash
python3 -m unittest discover -s pipeline/tests -v
python3 -m pipeline.run_pipeline --mode dry-run
```

### 2. GitHub Actions Cloud Deployment
1. Push this repository to GitHub (public repo gets unlimited free standard runner minutes; private repo gets 2,000 free minutes/month).
2. Open **Settings → Secrets and variables → Actions** and add only the secrets you want to enable (see `secrets.template.env`):
   - `GEMINI_API_KEY` *(Primary free-tier key from Google AI Studio)*
   - Optional fallbacks: `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`
   - Optional Google Sheets: `GOOGLE_SHEETS_SPREADSHEET_ID` and `GOOGLE_SERVICE_ACCOUNT_JSON_B64`
   - Optional Supabase: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (run `schema/supabase_schema.sql` in Supabase SQL Editor first)
   - Optional Telegram: `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`
3. Trigger a manual test via **Actions → Germany Intelligence Hub Pipeline → Run workflow** (`mode: dry-run` first, then `live`).

### 3. Google Sheets Destination Setup (Free, Zero Paid Add-ons)
1. Create a blank Google Sheet in Google Drive and copy the Spreadsheet ID from the URL (`docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`).
2. Create a Google Cloud Service Account with the **Google Sheets API** enabled (free), download its JSON key, and base64-encode it into `GOOGLE_SERVICE_ACCOUNT_JSON_B64`.
3. Click **Share** on your Google Sheet and grant **Editor** access to the Service Account email (`...@...iam.gserviceaccount.com`).
4. Alternatively, use the **Sheets & Export** view in the web workbench to download `germany_intel_sheet.csv` or copy TSV directly into Google Sheets.

---

## Known Limitations
- **Not exhaustive social media monitoring:** Walled-garden platforms (LinkedIn, X, Facebook groups, TikTok, Instagram) are intentionally excluded rather than bypassed.
- **GitHub Actions IP reputation on Reddit:** Public Reddit RSS may return `429`/`403` from shared cloud runners; official German feeds and GDELT remain primary.
- **No live deployment claimed:** Pushing to GitHub and adding your repository secrets is required to activate scheduled cloud runs.
