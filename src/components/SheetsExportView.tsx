import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { generateSheetsTsv, TRACK_SHORT_LABELS } from '../lib/intelEngine';
import type { IntelItem } from '../lib/types';

interface SheetsExportViewProps {
  items: IntelItem[];
  onExportCsv: () => void;
}

export function SheetsExportView({ items, onExportCsv }: SheetsExportViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyTsv = async () => {
    try {
      await navigator.clipboard.writeText(generateSheetsTsv(items));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Google Sheets Reporting &amp; Optional Sinks
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Exact 17-column reporting schema written by{' '}
            <span className="font-mono text-slate-800">pipeline/sinks.py</span>. Download CSV or
            copy TSV straight into Google Sheets, or configure Service Account secrets for automated
            6-hour appends.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyTsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied TSV' : 'Copy for Sheets'}</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {/* Sheet preview grid */}
      <section className="space-y-2" aria-label="Google Sheets column preview">
        <h2 className="text-base font-semibold text-slate-900">
          Sheet Preview: Germany_Intel_Feed ({items.length} rows)
        </h2>
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-mono text-slate-600">
                <th className="py-2.5 px-3 whitespace-nowrap">item_id</th>
                <th className="py-2.5 px-3 whitespace-nowrap">track</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">score</th>
                <th className="py-2.5 px-3 whitespace-nowrap">trust_tier</th>
                <th className="py-2.5 px-3 whitespace-nowrap">title</th>
                <th className="py-2.5 px-3 whitespace-nowrap">summary_en</th>
                <th className="py-2.5 px-3 whitespace-nowrap">summary_si</th>
                <th className="py-2.5 px-3 whitespace-nowrap">location</th>
                <th className="py-2.5 px-3 whitespace-nowrap">status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.map((item) => (
                <tr key={item.item_id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {item.item_id.slice(0, 10)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">
                    {TRACK_SHORT_LABELS[item.track]}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {item.relevance_score}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                    {item.trust_tier}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900 max-w-xs truncate">
                    {item.title}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 max-w-sm truncate">{item.summary_en}</td>
                  <td className="py-2.5 px-3 text-slate-600 max-w-sm truncate">{item.summary_si}</td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {item.location ?? 'Germany'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                    {item.processing_status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Setup guide for Google Sheets, Supabase, and Telegram */}
      <section className="grid grid-cols-1 md:grid-cols-3 bg-white border border-slate-200 rounded-lg divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="p-5 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">01. Google Sheets Destination</h3>
          <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
            <li>Create a Google Sheet and copy its ID from the URL.</li>
            <li>Enable the free Google Sheets API on a Google Cloud Service Account.</li>
            <li>Share the sheet with the Service Account email as Editor.</li>
            <li>
              Add <span className="font-mono text-slate-800">GOOGLE_SHEETS_SPREADSHEET_ID</span> and{' '}
              <span className="font-mono text-slate-800">GOOGLE_SERVICE_ACCOUNT_JSON_B64</span> to
              GitHub Secrets.
            </li>
          </ol>
        </div>

        <div className="p-5 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">02. Optional Supabase Free Tier</h3>
          <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
            <li>Create a free Supabase project (500 MB PostgreSQL).</li>
            <li>
              Run <span className="font-mono text-slate-800">schema/supabase_schema.sql</span> in
              the Supabase SQL Editor.
            </li>
            <li>
              Add <span className="font-mono text-slate-800">SUPABASE_URL</span> and{' '}
              <span className="font-mono text-slate-800">SUPABASE_SERVICE_ROLE_KEY</span> to GitHub
              Secrets.
            </li>
            <li>Upserts deduplicate automatically on canonical_url.</li>
          </ol>
        </div>

        <div className="p-5 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">03. Optional Telegram Alerts</h3>
          <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
            <li>Create a free bot via @BotFather and obtain the token.</li>
            <li>Retrieve your personal or channel numeric chat ID.</li>
            <li>
              Add <span className="font-mono text-slate-800">TELEGRAM_BOT_TOKEN</span> and{' '}
              <span className="font-mono text-slate-800">TELEGRAM_CHAT_ID</span> to GitHub Secrets.
            </li>
            <li>Sends concise EN + SI digests for items scoring 80+.</li>
          </ol>
        </div>
      </section>
    </div>
  );
}
