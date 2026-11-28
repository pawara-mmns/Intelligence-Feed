import {
  Activity,
  Database,
  FileCode2,
  FileSpreadsheet,
  Newspaper,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ActiveSection } from '../lib/types';

interface SidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  itemCount: number;
  queuedCount: number;
  degradedSourceCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveSection;
  label: string;
  icon: typeof Newspaper;
}> = [
  { id: 'feed', label: 'Intelligence Feed', icon: Newspaper },
  { id: 'sources', label: 'Source Health', icon: Activity },
  { id: 'quota', label: 'Quota & Queue', icon: ShieldCheck },
  { id: 'sheets', label: 'Sheets & Alerts', icon: FileSpreadsheet },
  { id: 'blueprint', label: 'Python Blueprint', icon: FileCode2 },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  itemCount,
  queuedCount,
  degradedSourceCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('feed');
            onCloseMobile();
          }}
          className="font-semibold text-[15px] tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Germany Intelligence Hub
        </a>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-2 focus-visible:outline-blue-700"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Primary workspace navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          let trailingCount: string | null = null;
          if (item.id === 'feed') trailingCount = String(itemCount);
          if (item.id === 'quota' && queuedCount > 0) trailingCount = String(queuedCount);
          if (item.id === 'sources' && degradedSourceCount > 0) trailingCount = `${degradedSourceCount} warn`;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700 ${
                isActive
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {trailingCount && (
                <span
                  className={`font-mono tabular-nums text-xs shrink-0 ${
                    item.id === 'sources' && degradedSourceCount > 0
                      ? 'text-amber-700'
                      : isActive
                        ? 'text-blue-700'
                        : 'text-slate-400'
                  }`}
                >
                  {trailingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1.5">
        <div className="flex items-center gap-2 text-slate-700 font-medium">
          <Database className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Free-Tier Cloud Profile</span>
        </div>
        <p className="leading-relaxed">
          Python 3.11 + GitHub Actions · Zero paid fallback · DE / EN / SI summaries
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
}
