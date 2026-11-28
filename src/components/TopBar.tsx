import { Download, Menu, RefreshCw } from 'lucide-react';
import type { ActiveSection } from '../lib/types';

interface TopBarProps {
  activeSection: ActiveSection;
  isCollecting: boolean;
  onRunCollectors: () => void;
  onExportCsv: () => void;
  onOpenMobileMenu: () => void;
}

const SECTION_TITLES: Record<ActiveSection, { short: string; full: string }> = {
  feed: { short: 'Intelligence Feed', full: 'Germany Hub / Intelligence Feed' },
  sources: { short: 'Source Health', full: 'Germany Hub / Source Health & Audit' },
  quota: { short: 'Quota & Queue', full: 'Germany Hub / Quota Guard & Queue' },
  sheets: { short: 'Sheets & Alerts', full: 'Germany Hub / Sheets & Alerts Export' },
  blueprint: { short: 'Python Blueprint', full: 'Germany Hub / Python & Actions Blueprint' },
};

export function TopBar({
  activeSection,
  isCollecting,
  onRunCollectors,
  onExportCsv,
  onOpenMobileMenu,
}: TopBarProps) {
  const title = SECTION_TITLES[activeSection];
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md focus-visible:outline-2 focus-visible:outline-blue-700"
        >
          <Menu className="w-5 h-5" />
        </button>
        <p className="text-sm font-medium text-slate-600 truncate sm:hidden">{title.short}</p>
        <p className="text-sm font-medium text-slate-600 truncate hidden sm:block">{title.full}</p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onExportCsv}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>

        <button
          type="button"
          onClick={onRunCollectors}
          disabled={isCollecting}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isCollecting ? 'animate-spin' : ''}`} />
          <span>{isCollecting ? 'Collecting...' : 'Run Collectors'}</span>
        </button>
      </div>
    </header>
  );
}
