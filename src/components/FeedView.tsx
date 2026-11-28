import { ExternalLink, Search, SlidersHorizontal } from 'lucide-react';
import {
  getSummaryByLanguage,
  sanitizeHttpUrl,
  TRACK_SHORT_LABELS,
  TRUST_TIER_LABELS,
  type FeedFilterState,
} from '../lib/intelEngine';
import type { IntelItem, LanguageCode, TrackId } from '../lib/types';

interface FeedViewProps {
  items: IntelItem[];
  allCount: number;
  metrics: {
    totalItems: number;
    officialCount: number;
    summarizedCount: number;
    queuedCount: number;
    healthySources: number;
    totalSources: number;
    totalDeduped: number;
  };
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  filters: FeedFilterState;
  onFiltersChange: (next: FeedFilterState) => void;
  selectedItemId: string | null;
  onSelectItem: (item: IntelItem) => void;
  isCollecting: boolean;
  runNotice: string | null;
}

const TRACK_TABS: Array<{ id: TrackId | 'all'; label: string }> = [
  { id: 'all', label: 'All Tracks' },
  { id: 'jobs_it_cloud', label: 'Jobs: IT & Cloud' },
  { id: 'ausbildung', label: 'Ausbildung' },
  { id: 'visa_immigration', label: 'Visa & Immigration' },
  { id: 'au_pair', label: 'Au Pair' },
  { id: 'german_learning', label: 'German Learning' },
];

const LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'si', label: 'සිංහල' },
];

function formatShortDate(iso: string | null): string {
  if (!iso) return 'Undated';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function FeedView({
  items,
  allCount,
  metrics,
  language,
  onLanguageChange,
  filters,
  onFiltersChange,
  selectedItemId,
  onSelectItem,
  isCollecting,
  runNotice,
}: FeedViewProps) {
  const hasActiveFilter =
    filters.track !== 'all' ||
    filters.trustTier !== 'all' ||
    filters.status !== 'all' ||
    filters.query.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Germany Intelligence Feed
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Verified free-tier signals across Germany IT/cloud/data center jobs, Ausbildung, visa &amp;
            Chancenkarte rules, Au Pair, and German learning—deduplicated before AI summarization.
          </p>
        </div>

        <div
          role="group"
          aria-label="Summary display language"
          className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start md:self-auto"
        >
          {LANGUAGES.map((entry) => {
            const active = language === entry.code;
            return (
              <button
                key={entry.code}
                type="button"
                aria-pressed={active}
                onClick={() => onLanguageChange(entry.code)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {entry.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact single-level KPI strip with symmetric hairline dividers */}
      <section
        aria-label="Pipeline metrics overview"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden"
      >
        <div className="p-4 bg-white">
          <p className="text-xs text-slate-500">Tracked Signals</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {metrics.totalItems}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
            {metrics.officialCount} official sources
          </p>
        </div>
        <div className="p-4 bg-white">
          <p className="text-xs text-slate-500">Pre-AI Deduplicated</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {metrics.totalDeduped}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Filtered before LLM calls</p>
        </div>
        <div className="p-4 bg-white">
          <p className="text-xs text-slate-500">AI Summarized / Queued</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {metrics.summarizedCount} / {metrics.queuedCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Free-tier quota guarded</p>
        </div>
        <div className="p-4 bg-white">
          <p className="text-xs text-slate-500">Healthy Collectors</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {metrics.healthySources}/{metrics.totalSources}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Allowlisted HTTPS adapters</p>
        </div>
      </section>

      {runNotice && (
        <div
          role="status"
          className="px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-900"
        >
          {runNotice}
        </div>
      )}

      {/* Filter toolbar */}
      <section className="space-y-3" aria-label="Intelligence filters">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
          {TRACK_TABS.map((tab) => {
            const active = filters.track === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFiltersChange({ ...filters, track: tab.id })}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <label htmlFor="intel-search-input" className="sr-only">
              Search titles, keywords, locations in English, German, or Sinhala
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="intel-search-input"
              type="search"
              value={filters.query}
              onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
              placeholder="Search English, Deutsch, or සිංහල (e.g. Frankfurt, Chancenkarte, Fachinformatiker, ෆ්‍රැන්ක්ෆර්ට්)..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 hidden sm:block shrink-0" aria-hidden="true" />
            <label htmlFor="trust-tier-select" className="sr-only">
              Filter by source trust tier
            </label>
            <select
              id="trust-tier-select"
              value={filters.trustTier}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  trustTier: e.target.value as FeedFilterState['trustTier'],
                })
              }
              className="w-full sm:w-auto min-w-0 px-2.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-blue-700"
            >
              <option value="all">All Trust Tiers</option>
              <option value="official">Official Sources</option>
              <option value="public_index">Public Index (GDELT)</option>
              <option value="community">Community (last30days)</option>
            </select>

            <label htmlFor="status-select" className="sr-only">
              Filter by AI processing status
            </label>
            <select
              id="status-select"
              value={filters.status}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  status: e.target.value as FeedFilterState['status'],
                })
              }
              className="w-full sm:w-auto min-w-0 px-2.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-blue-700"
            >
              <option value="all">All Statuses</option>
              <option value="summarized">Summarized</option>
              <option value="queued_quota">Queued (Quota)</option>
              <option value="deterministic_only">Deterministic</option>
            </select>
          </div>
        </div>
      </section>

      {/* Main list */}
      {isCollecting ? (
        <div
          aria-label="Loading collected intelligence items"
          className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200"
        >
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="p-5 animate-pulse space-y-2.5">
              <div className="h-3 w-48 bg-slate-200 rounded" />
              <div className="h-5 w-3/4 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            No intelligence items match your current filters
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {allCount > 0
              ? `All ${allCount} collected records were hidden by the active track, trust tier, or multilingual query filter.`
              : 'Run the free-tier collectors to fetch fresh Germany jobs, visa, Ausbildung, and learning items.'}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() =>
                onFiltersChange({
                  track: 'all',
                  trustTier: 'all',
                  status: 'all',
                  query: '',
                })
              }
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div
          data-testid="intel-feed-list"
          className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200"
        >
          {items.map((item) => {
            const safeUrl = sanitizeHttpUrl(item.provenance_url);
            const isSelected = selectedItemId === item.item_id;
            const summaryText = getSummaryByLanguage(item, language);
            const statusText =
              item.processing_status === 'summarized'
                ? 'Summarized'
                : item.processing_status === 'queued_quota'
                  ? 'Queued'
                  : 'Deterministic';
            const statusColor =
              item.processing_status === 'summarized'
                ? 'text-emerald-700'
                : item.processing_status === 'queued_quota'
                  ? 'text-amber-700'
                  : 'text-slate-600';

            return (
              <article
                key={item.item_id}
                className={`p-5 transition-colors ${
                  isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                }`}
              >
                {/* Unboxed inline metadata line (zero pills) */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    {TRACK_SHORT_LABELS[item.track]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{TRUST_TIER_LABELS[item.trust_tier]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.source_name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatShortDate(item.published_at_utc)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-700">
                    Score {item.relevance_score}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium ${statusColor}`}>{statusText}</span>
                </div>

                <div className="mt-2 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <h2 className="text-base font-semibold text-slate-900 leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className="text-left hover:text-blue-700 transition-colors focus-visible:outline-2 focus-visible:outline-blue-700 rounded-xs"
                      >
                        {item.title}
                      </button>
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                      {summaryText}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 sm:pt-0.5">
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      Inspect
                    </button>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open source URL for ${item.title}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Source</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {item.location && (
                  <p className="mt-2 text-xs text-slate-500">
                    Location: {item.location}
                    {item.action_deadline ? ` · Deadline: ${item.action_deadline}` : ''}
                    {item.matched_keywords.length > 0
                      ? ` · Matched: ${item.matched_keywords.slice(0, 4).join(', ')}`
                      : ''}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
