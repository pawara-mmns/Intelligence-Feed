import type {
  IntelItem,
  LanguageCode,
  ProcessingStatus,
  QuotaLedger,
  SourceHealthRecord,
  TrackId,
  TrustTier,
} from './types';

export const TRACK_LABELS: Record<TrackId, string> = {
  jobs_it_cloud: 'Jobs: Networking, Cloud & Data Center',
  ausbildung: 'Ausbildung & Dual Training',
  visa_immigration: 'Visa & Immigration',
  au_pair: 'Au Pair Germany',
  german_learning: 'German Learning (A1–C1)',
};

export const TRACK_SHORT_LABELS: Record<TrackId, string> = {
  jobs_it_cloud: 'Jobs: IT & Cloud',
  ausbildung: 'Ausbildung',
  visa_immigration: 'Visa & Immigration',
  au_pair: 'Au Pair',
  german_learning: 'German Learning',
};

export const TRUST_TIER_LABELS: Record<TrustTier, string> = {
  official: 'Official Source',
  public_index: 'Public Index',
  community: 'Community Signal',
};

export const SHEET_COLUMNS = [
  'item_id',
  'collected_at_utc',
  'published_at_utc',
  'track',
  'relevance_score',
  'trust_tier',
  'source_name',
  'original_language',
  'title',
  'summary_en',
  'summary_de',
  'summary_si',
  'location',
  'action_deadline',
  'provenance_url',
  'ai_provider',
  'processing_status',
] as const;

export const VERIFIED_FREE_MODELS: Record<string, readonly string[]> = {
  gemini: [
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
  ],
  groq: ['llama-3.1-8b-instant', 'qwen/qwen3-32b'],
  openrouter: [
    'meta-llama/llama-3.3-70b-instruct:free',
    'google/gemma-3-27b-it:free',
  ],
  cloudflare: ['@cf/meta/llama-3.1-8b-instruct-fast'],
};

export interface FeedFilterState {
  track: TrackId | 'all';
  trustTier: TrustTier | 'all';
  status: ProcessingStatus | 'all';
  query: string;
}

/**
 * Validates external provenance links to prevent javascript:/data: injection.
 */
export function sanitizeHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getSummaryByLanguage(item: IntelItem, lang: LanguageCode): string {
  if (lang === 'de') return item.summary_de;
  if (lang === 'si') return item.summary_si;
  return item.summary_en;
}

/**
 * Deterministic client-side filter supporting EN, DE, and Sinhala queries across all fields.
 */
export function filterIntelItems(
  items: IntelItem[],
  filters: FeedFilterState
): IntelItem[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  return items.filter((item) => {
    if (filters.track !== 'all' && item.track !== filters.track) {
      return false;
    }
    if (filters.trustTier !== 'all' && item.trust_tier !== filters.trustTier) {
      return false;
    }
    if (filters.status !== 'all' && item.processing_status !== filters.status) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      item.title,
      item.raw_excerpt,
      item.summary_en,
      item.summary_de,
      item.summary_si,
      item.source_name,
      item.location ?? '',
      item.organization ?? '',
      item.matched_keywords.join(' '),
      TRACK_LABELS[item.track],
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function canRunFreeAiRequest(
  ledger: QuotaLedger,
  provider: string,
  model: string,
  estimatedTokens = 1500
): { allowed: boolean; reason: string } {
  const allowedModels = VERIFIED_FREE_MODELS[provider];
  if (!allowedModels) {
    return {
      allowed: false,
      reason: `Provider "${provider}" is outside the verified-free allowlist.`,
    };
  }
  if (provider === 'openrouter' && !model.endsWith(':free') && !ledger.allow_paid_fallback) {
    return {
      allowed: false,
      reason: `OpenRouter model "${model}" blocked: ":free" suffix required.`,
    };
  }
  if (!ledger.allow_paid_fallback && !allowedModels.includes(model)) {
    return {
      allowed: false,
      reason: `Model "${model}" blocked while ALLOW_PAID_FALLBACK is disabled.`,
    };
  }
  if (ledger.total_requests + 1 > ledger.max_daily_requests) {
    return {
      allowed: false,
      reason: `Daily request limit reached (${ledger.max_daily_requests} RPD). Item routed to queue.`,
    };
  }
  if (ledger.total_tokens + estimatedTokens > ledger.max_daily_tokens) {
    return {
      allowed: false,
      reason: `Daily token limit reached (${ledger.max_daily_tokens} TPD). Item routed to queue.`,
    };
  }
  return { allowed: true, reason: 'Permitted within free-tier budget.' };
}

function escapeCsvCell(value: unknown): string {
  const str = value == null ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateSheetsCsv(items: IntelItem[]): string {
  const header = SHEET_COLUMNS.join(',');
  const rows = items.map((item) =>
    SHEET_COLUMNS.map((col) => escapeCsvCell(item[col as keyof IntelItem])).join(',')
  );
  return [header, ...rows].join('\n');
}

export function generateSheetsTsv(items: IntelItem[]): string {
  const header = SHEET_COLUMNS.join('\t');
  const rows = items.map((item) =>
    SHEET_COLUMNS.map((col) => {
      const val = item[col as keyof IntelItem];
      return (val == null ? '' : String(val)).replace(/[\t\r\n]+/g, ' ');
    }).join('\t')
  );
  return [header, ...rows].join('\n');
}

export function computePipelineMetrics(
  items: IntelItem[],
  health: SourceHealthRecord[]
) {
  const officialCount = items.filter((i) => i.trust_tier === 'official').length;
  const summarizedCount = items.filter((i) => i.processing_status === 'summarized').length;
  const queuedCount = items.filter((i) => i.processing_status === 'queued_quota').length;
  const healthySources = health.filter((h) => h.status === 'ok').length;
  const totalFetched = health.reduce((sum, h) => sum + h.fetched_count, 0);
  const totalDeduped = health.reduce((sum, h) => sum + h.deduped_count, 0);

  return {
    totalItems: items.length,
    officialCount,
    summarizedCount,
    queuedCount,
    healthySources,
    totalSources: health.length,
    totalFetched,
    totalDeduped,
  };
}
