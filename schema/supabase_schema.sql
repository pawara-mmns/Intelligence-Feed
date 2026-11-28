-- Germany Intelligence Hub - Optional Supabase Free-Tier Schema (PostgreSQL)
-- Fits comfortably inside Supabase Free Tier (500 MB database, 2 active projects).

create table if not exists public.intel_items (
  item_id text primary key,
  canonical_url text not null unique,
  provenance_url text not null,
  content_hash text not null,
  source_id text not null,
  source_name text not null,
  trust_tier text not null check (trust_tier in ('official', 'public_index', 'community')),
  track text not null check (track in ('jobs_it_cloud', 'ausbildung', 'visa_immigration', 'au_pair', 'german_learning')),
  original_language text not null default 'en',
  title text not null,
  raw_excerpt text not null,
  location text,
  organization text,
  action_deadline text,
  relevance_score integer not null default 0,
  matched_keywords text[] not null default '{}',
  summary_en text,
  summary_de text,
  summary_si text,
  key_takeaways jsonb not null default '[]'::jsonb,
  ai_provider text,
  ai_model text,
  processing_status text not null check (processing_status in ('summarized', 'queued_quota', 'deterministic_only', 'failed')),
  published_at_utc timestamptz,
  collected_at_utc timestamptz not null default now()
);

create index if not exists idx_intel_items_track_collected
  on public.intel_items (track, collected_at_utc desc);

create index if not exists idx_intel_items_content_hash
  on public.intel_items (content_hash);

create index if not exists idx_intel_items_status
  on public.intel_items (processing_status);

create table if not exists public.source_health_runs (
  run_id text not null,
  source_id text not null,
  source_name text not null,
  adapter text not null,
  status text not null check (status in ('ok', 'degraded', 'rate_limited', 'error', 'skipped')),
  http_status integer,
  latency_ms integer not null default 0,
  fetched_count integer not null default 0,
  kept_count integer not null default 0,
  deduped_count integer not null default 0,
  error_message text,
  checked_at_utc timestamptz not null default now(),
  primary key (run_id, source_id)
);

create table if not exists public.ai_quota_ledger (
  usage_date date not null,
  provider text not null,
  requests_used integer not null default 0,
  tokens_used integer not null default 0,
  queued_overflow_count integer not null default 0,
  updated_at_utc timestamptz not null default now(),
  primary key (usage_date, provider)
);

create table if not exists public.processing_queue (
  item_id text primary key references public.intel_items(item_id) on delete cascade,
  reason text not null,
  attempts integer not null default 0,
  enqueued_at_utc timestamptz not null default now(),
  last_attempt_utc timestamptz
);
