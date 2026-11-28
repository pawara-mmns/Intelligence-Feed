export type TrackId =
  | 'jobs_it_cloud'
  | 'ausbildung'
  | 'visa_immigration'
  | 'au_pair'
  | 'german_learning';

export type TrustTier = 'official' | 'public_index' | 'community';
export type LanguageCode = 'en' | 'de' | 'si';
export type ProcessingStatus =
  | 'summarized'
  | 'queued_quota'
  | 'deterministic_only'
  | 'failed';

export type SourceHealthStatus =
  | 'ok'
  | 'degraded'
  | 'rate_limited'
  | 'error'
  | 'skipped';

export interface IntelItem {
  item_id: string;
  canonical_url: string;
  provenance_url: string;
  content_hash: string;
  source_id: string;
  source_name: string;
  trust_tier: TrustTier;
  track: TrackId;
  original_language: string;
  title: string;
  raw_excerpt: string;
  relevance_score: number;
  matched_keywords: string[];
  summary_en: string;
  summary_de: string;
  summary_si: string;
  key_takeaways: string[];
  location: string | null;
  organization: string | null;
  action_deadline: string | null;
  ai_provider: string;
  ai_model: string;
  processing_status: ProcessingStatus;
  published_at_utc: string | null;
  collected_at_utc: string;
}

export interface SourceHealthRecord {
  run_id: string;
  source_id: string;
  source_name: string;
  adapter: string;
  status: SourceHealthStatus;
  http_status: number | null;
  latency_ms: number;
  fetched_count: number;
  kept_count: number;
  deduped_count: number;
  error_message: string | null;
  checked_at_utc: string;
}

export interface QuotaLedger {
  usage_date: string;
  total_requests: number;
  total_tokens: number;
  max_daily_requests: number;
  max_daily_tokens: number;
  allow_paid_fallback: boolean;
  queued_overflow: number;
  providers: Record<string, { requests: number; tokens: number }>;
  updated_at_utc: string;
}

export interface QueueEntry {
  item: IntelItem;
  reason: string;
  attempts: number;
  enqueued_at_utc: string;
}

export interface SourceAuditRow {
  source: string;
  origin: string;
  mode: 'Integrated' | 'Best-Effort' | 'Excluded';
  costPolicy: string;
  accessNotes: string;
}

export interface ProviderGuardSpec {
  id: 'gemini' | 'groq' | 'openrouter' | 'cloudflare';
  name: string;
  role: 'Primary' | 'Optional Verified-Free Fallback';
  freeLimits: string;
  allowedModels: string[];
  billingGuard: string;
}

export interface BlueprintFile {
  path: string;
  category: 'Pipeline (Python)' | 'Workflow & Config' | 'Schema & Output' | 'Documentation';
  description: string;
}

export type ActiveSection =
  | 'feed'
  | 'sources'
  | 'quota'
  | 'sheets'
  | 'blueprint';
