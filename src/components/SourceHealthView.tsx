import { LAST30DAYS_AUDIT_MATRIX } from '../lib/seedData';
import type { SourceHealthRecord } from '../lib/types';

interface SourceHealthViewProps {
  health: SourceHealthRecord[];
}

function statusMeta(status: SourceHealthRecord['status']): { label: string; className: string } {
  switch (status) {
    case 'ok':
      return { label: 'Nominal', className: 'text-emerald-700 font-medium' };
    case 'degraded':
      return { label: 'Degraded', className: 'text-amber-700 font-medium' };
    case 'rate_limited':
      return { label: 'Rate Limited', className: 'text-amber-700 font-medium' };
    case 'error':
      return { label: 'Error', className: 'text-red-700 font-medium' };
    default:
      return { label: 'Skipped', className: 'text-slate-600 font-medium' };
  }
}

export function SourceHealthView({ health }: SourceHealthViewProps) {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Source Health &amp; Upstream Access Audit
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          Every collector runs against a strict HTTPS host allowlist with exponential backoff and logs
          HTTP status, latency, and pre-AI deduplication counts. Restricted social platforms are
          explicitly audited and excluded rather than bypassed.
        </p>
      </div>

      <section className="space-y-3" aria-label="Collector health telemetry">
        <h2 className="text-base font-semibold text-slate-900">Latest Collector Run Health</h2>
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-4">Source Adapter</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">HTTP</th>
                <th className="py-3 px-4 text-right">Latency</th>
                <th className="py-3 px-4 text-right">Fetched</th>
                <th className="py-3 px-4 text-right">Kept</th>
                <th className="py-3 px-4 text-right">Deduped</th>
                <th className="py-3 px-4">Diagnostics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {health.map((row) => {
                const st = statusMeta(row.status);
                return (
                  <tr key={`${row.run_id}-${row.source_id}`} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{row.source_name}</p>
                      <p className="text-xs font-mono text-slate-500">{row.source_id}</p>
                    </td>
                    <td className={`py-3 px-4 whitespace-nowrap ${st.className}`}>{st.label}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.http_status ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.latency_ms} ms
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {row.fetched_count}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {row.kept_count}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {row.deduped_count}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                      {row.error_message ?? 'OK · Verified provenance URLs'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3" aria-label="Upstream verification and last30days-skill audit">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            Upstream Verification &amp; last30days-skill Integration Matrix
          </h2>
          <p className="text-xs text-slate-600 max-w-3xl">
            Evaluation of official German public feeds alongside{' '}
            <span className="font-mono text-slate-800">mvanhorn/last30days-skill</span> free modes.
            Only keyless, terms-compliant modes are enabled for scheduled GitHub Actions runs.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-4">Source / Platform</th>
                <th className="py-3 px-4">Origin</th>
                <th className="py-3 px-4">MVP Decision</th>
                <th className="py-3 px-4">Cost &amp; Auth Policy</th>
                <th className="py-3 px-4">Verified Access Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {LAST30DAYS_AUDIT_MATRIX.map((entry) => {
                const modeClass =
                  entry.mode === 'Integrated'
                    ? 'text-emerald-700 font-medium'
                    : entry.mode === 'Best-Effort'
                      ? 'text-amber-700 font-medium'
                      : 'text-red-700 font-medium';
                return (
                  <tr key={entry.source} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">{entry.source}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{entry.origin}</td>
                    <td className={`py-3 px-4 whitespace-nowrap ${modeClass}`}>{entry.mode}</td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {entry.costPolicy}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-md leading-relaxed">
                      {entry.accessNotes}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
