import { PROVIDER_GUARD_SPECS } from '../lib/seedData';
import type { IntelItem, QueueEntry, QuotaLedger } from '../lib/types';

interface QuotaQueueViewProps {
  quota: QuotaLedger;
  queue: QueueEntry[];
  onProcessQueuedItem: (item: IntelItem) => void;
  isSummarizing: boolean;
}

export function QuotaQueueView({
  quota,
  queue,
  onProcessQueuedItem,
  isSummarizing,
}: QuotaQueueViewProps) {
  const reqPct = Math.min(100, Math.round((quota.total_requests / quota.max_daily_requests) * 100));
  const tokPct = Math.min(100, Math.round((quota.total_tokens / quota.max_daily_tokens) * 100));

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Hard Quota Guard &amp; Unprocessed Queue
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          Zero-billing enforcement blocks non-allowlisted or paid models before dispatch. When daily
          free-tier limits are reached, filtered records are preserved in{' '}
          <span className="font-mono text-slate-800">state/unprocessed_queue.json</span> for the next
          scheduled GitHub Actions cycle.
        </p>
      </div>

      {/* Budget bars */}
      <section className="grid grid-cols-1 md:grid-cols-3 bg-white border border-slate-200 rounded-lg divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Daily AI Requests</span>
            <span className="font-mono tabular-nums text-slate-900 font-medium">
              {quota.total_requests} / {quota.max_daily_requests} RPD
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-700 transition-all" style={{ width: `${reqPct}%` }} />
          </div>
          <p className="text-xs text-slate-500">UTC date: {quota.usage_date}</p>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Daily Token Budget</span>
            <span className="font-mono tabular-nums text-slate-900 font-medium">
              {quota.total_tokens.toLocaleString()} / {quota.max_daily_tokens.toLocaleString()}
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-700 transition-all" style={{ width: `${tokPct}%` }} />
          </div>
          <p className="text-xs text-slate-500">Hard stop before paid billing threshold</p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs text-slate-500">Billing Safeguard Mode</p>
          <p className="text-lg font-semibold text-emerald-700">
            {quota.allow_paid_fallback ? 'Paid Fallback Enabled' : 'Zero-Billing Strict Lock'}
          </p>
          <p className="text-xs font-mono text-slate-600">
            ALLOW_PAID_FALLBACK={String(quota.allow_paid_fallback)}
          </p>
        </div>
      </section>

      {/* Provider allowlist table */}
      <section className="space-y-3" aria-label="Verified free-tier AI provider chain">
        <h2 className="text-base font-semibold text-slate-900">
          Verified-Free AI Provider Fallback Chain
        </h2>
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Verified Free Limits</th>
                <th className="py-3 px-4">Permitted Models</th>
                <th className="py-3 px-4">Billing Guardrail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {PROVIDER_GUARD_SPECS.map((provider) => (
                <tr key={provider.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {provider.name}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {provider.role}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{provider.freeLimits}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-700">
                    {provider.allowedModels.join(', ')}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{provider.billingGuard}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Unprocessed Queue */}
      <section className="space-y-3" aria-label="Queued unprocessed items">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Unprocessed Queue ({queue.length})
          </h2>
          <span className="text-xs font-mono text-slate-500">state/unprocessed_queue.json</span>
        </div>

        {queue.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-600">
            Queue is empty. All filtered records have been summarized within free-tier quotas.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {queue.map((entry) => (
              <div
                key={entry.item.item_id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900">{entry.item.title}</p>
                  <p className="text-xs text-slate-500">
                    Reason: {entry.reason} · Enqueued{' '}
                    <span className="font-mono tabular-nums">{entry.enqueued_at_utc}</span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSummarizing}
                  onClick={() => onProcessQueuedItem(entry.item)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  Process via Gemini
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
