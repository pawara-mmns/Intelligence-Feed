import { ExternalLink, RefreshCw, X } from 'lucide-react';
import { sanitizeHttpUrl, TRACK_LABELS, TRUST_TIER_LABELS } from '../lib/intelEngine';
import type { IntelItem } from '../lib/types';

interface ItemDetailDrawerProps {
  item: IntelItem | null;
  onClose: () => void;
  onSummarizeItem: (item: IntelItem) => void;
  isSummarizing: boolean;
  summarizeError: string | null;
}

export function ItemDetailDrawer({
  item,
  onClose,
  onSummarizeItem,
  isSummarizing,
  summarizeError,
}: ItemDetailDrawerProps) {
  if (!item) return null;
  const safeUrl = sanitizeHttpUrl(item.provenance_url);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Intelligence details for ${item.title}`}
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        className="fixed inset-0 bg-slate-900/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {TRACK_LABELS[item.track]} · {TRUST_TIER_LABELS[item.trust_tier]}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 leading-snug">
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-2 focus-visible:outline-blue-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div className="grid grid-cols-2 gap-4 text-xs pb-5 border-b border-slate-200">
            <div>
              <p className="text-slate-500">Source Adapter</p>
              <p className="mt-0.5 font-medium text-slate-900">{item.source_name}</p>
            </div>
            <div>
              <p className="text-slate-500">Relevance &amp; Status</p>
              <p className="mt-0.5 font-mono tabular-nums text-slate-900">
                Score {item.relevance_score}/100 · {item.processing_status}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Location / Organization</p>
              <p className="mt-0.5 font-medium text-slate-900">
                {item.location ?? 'Germany'}
                {item.organization ? ` · ${item.organization}` : ''}
              </p>
            </div>
            <div>
              <p className="text-slate-500">AI Provider / Hash</p>
              <p className="mt-0.5 font-mono tabular-nums text-slate-900 truncate">
                {item.ai_provider} ({item.ai_model}) · {item.content_hash.slice(0, 10)}
              </p>
            </div>
          </div>

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Trilingual Intelligence Summaries
              </h3>
              <button
                type="button"
                disabled={isSummarizing}
                onClick={() => onSummarizeItem(item)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSummarizing ? 'animate-spin' : ''}`} />
                <span>{isSummarizing ? 'Summarizing...' : 'Summarize via Gemini'}</span>
              </button>
            </div>

            {summarizeError && (
              <div
                role="alert"
                className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800 leading-relaxed"
              >
                {summarizeError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500">English Summary</p>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">{item.summary_en}</p>
              </div>
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-500">Deutsche Zusammenfassung</p>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">{item.summary_de}</p>
              </div>
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-500">සිංහල සාරාංශය (Sinhala)</p>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">{item.summary_si}</p>
              </div>
            </div>
          </section>

          {item.key_takeaways.length > 0 && (
            <section className="pt-4 border-t border-slate-200 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">Key Takeaways</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                {item.key_takeaways.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="pt-4 border-t border-slate-200 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">Raw Source Excerpt &amp; Provenance</h3>
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-md p-3">
              {item.raw_excerpt}
            </p>
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline break-all"
              >
                <span>{safeUrl}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
