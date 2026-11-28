import { useEffect, useMemo, useState } from 'react';
import { BlueprintExplorerView } from './components/BlueprintExplorerView';
import { FeedView } from './components/FeedView';
import { ItemDetailDrawer } from './components/ItemDetailDrawer';
import { QuotaQueueView } from './components/QuotaQueueView';
import { SheetsExportView } from './components/SheetsExportView';
import { Sidebar } from './components/Sidebar';
import { SourceHealthView } from './components/SourceHealthView';
import { TopBar } from './components/TopBar';
import {
  computePipelineMetrics,
  filterIntelItems,
  generateSheetsCsv,
  type FeedFilterState,
} from './lib/intelEngine';
import {
  INITIAL_HEALTH,
  INITIAL_ITEMS,
  INITIAL_QUEUE,
  INITIAL_QUOTA,
} from './lib/seedData';
import type {
  ActiveSection,
  IntelItem,
  LanguageCode,
  QueueEntry,
  QuotaLedger,
  SourceHealthRecord,
} from './lib/types';

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('feed');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [items, setItems] = useState<IntelItem[]>(INITIAL_ITEMS);
  const [health, setHealth] = useState<SourceHealthRecord[]>(INITIAL_HEALTH);
  const [quota, setQuota] = useState<QuotaLedger>(INITIAL_QUOTA);
  const [queue, setQueue] = useState<QueueEntry[]>(INITIAL_QUEUE);

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [filters, setFilters] = useState<FeedFilterState>({
    track: 'all',
    trustTier: 'all',
    status: 'all',
    query: '',
  });

  const [selectedItem, setSelectedItem] = useState<IntelItem | null>(null);
  const [isCollecting, setIsCollecting] = useState(false);
  const [runNotice, setRunNotice] = useState<string | null>(null);

  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summarizeError, setSummarizeError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/bootstrap')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            items?: IntelItem[];
            health?: SourceHealthRecord[];
            quota?: QuotaLedger;
            queue?: QueueEntry[];
          } | null
        ) => {
          if (!data) return;
          if (Array.isArray(data.items) && data.items.length > 0) setItems(data.items);
          if (Array.isArray(data.health) && data.health.length > 0) setHealth(data.health);
          if (data.quota) setQuota(data.quota);
          if (Array.isArray(data.queue)) setQueue(data.queue);
        }
      )
      .catch(() => {
        // Seed data remains active if server bootstrap is unreachable
      });
  }, []);

  const filteredItems = useMemo(() => filterIntelItems(items, filters), [items, filters]);
  const metrics = useMemo(() => computePipelineMetrics(items, health), [items, health]);
  const degradedSourceCount = useMemo(
    () => health.filter((h) => h.status !== 'ok').length,
    [health]
  );

  const handleRunCollectors = async () => {
    setIsCollecting(true);
    setRunNotice(null);
    try {
      const res = await fetch('/api/pipeline/run', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        summary?: {
          run_id: string;
          fetched_total: number;
          filtered_kept: number;
          deduped: number;
        };
        newItems?: IntelItem[];
        health?: SourceHealthRecord[];
      };

      if (!res.ok || !data.ok) {
        setRunNotice(data.error ?? 'Collector run failed; inspect Source Health for details.');
        return;
      }

      if (Array.isArray(data.health) && data.health.length > 0) {
        setHealth(data.health);
      }

      if (Array.isArray(data.newItems) && data.newItems.length > 0) {
        setItems((prev) => {
          const seen = new Set(prev.map((p) => p.canonical_url));
          const merged = [...data.newItems!.filter((n) => !seen.has(n.canonical_url)), ...prev];
          return merged;
        });
      }

      if (data.summary) {
        setRunNotice(
          `Python collector run ${data.summary.run_id} completed: ${data.summary.fetched_total} fetched, ${data.summary.filtered_kept} kept after deterministic filtering, ${data.summary.deduped} deduplicated before AI.`
        );
      }
    } catch {
      setRunNotice('Unable to reach the local pipeline endpoint. Sample dataset remains loaded.');
    } finally {
      setIsCollecting(false);
    }
  };

  const handleSummarizeItem = async (target: IntelItem) => {
    setIsSummarizing(true);
    setSummarizeError(null);
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(target),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        provider?: string;
        model?: string;
        quota?: QuotaLedger;
        result?: {
          summary_en: string;
          summary_de: string;
          summary_si: string;
          key_takeaways: string[];
          action_deadline?: string | null;
        };
      };

      if (data.quota) setQuota(data.quota);

      if (!res.ok || !data.ok || !data.result) {
        setSummarizeError(data.error ?? 'Gemini summarization failed.');
        return;
      }

      const updated: IntelItem = {
        ...target,
        summary_en: data.result.summary_en,
        summary_de: data.result.summary_de,
        summary_si: data.result.summary_si,
        key_takeaways: data.result.key_takeaways,
        action_deadline: data.result.action_deadline ?? target.action_deadline,
        ai_provider: data.provider ?? 'gemini',
        ai_model: data.model ?? 'gemini-4-hydrogen',
        processing_status: 'summarized',
      };

      setItems((prev) => prev.map((it) => (it.item_id === updated.item_id ? updated : it)));
      setQueue((prev) => prev.filter((q) => q.item.item_id !== updated.item_id));
      setSelectedItem((prev) => (prev?.item_id === updated.item_id ? updated : prev));
    } catch {
      setSummarizeError('Network error reaching /api/summarize.');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleExportCsv = () => {
    const csv = generateSheetsCsv(filteredItems.length > 0 ? filteredItems : items);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `germany-intel-hub-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="top" className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          setSummarizeError(null);
        }}
        itemCount={items.length}
        queuedCount={queue.length}
        degradedSourceCount={degradedSourceCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          isCollecting={isCollecting}
          onRunCollectors={handleRunCollectors}
          onExportCsv={handleExportCsv}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {activeSection === 'feed' && (
            <FeedView
              items={filteredItems}
              allCount={items.length}
              metrics={metrics}
              language={language}
              onLanguageChange={setLanguage}
              filters={filters}
              onFiltersChange={setFilters}
              selectedItemId={selectedItem?.item_id ?? null}
              onSelectItem={(item) => {
                setSummarizeError(null);
                setSelectedItem(item);
              }}
              isCollecting={isCollecting}
              runNotice={runNotice}
            />
          )}

          {activeSection === 'sources' && <SourceHealthView health={health} />}

          {activeSection === 'quota' && (
            <QuotaQueueView
              quota={quota}
              queue={queue}
              onProcessQueuedItem={(item) => {
                setSelectedItem(item);
                void handleSummarizeItem(item);
              }}
              isSummarizing={isSummarizing}
            />
          )}

          {activeSection === 'sheets' && (
            <SheetsExportView items={items} onExportCsv={handleExportCsv} />
          )}

          {activeSection === 'blueprint' && <BlueprintExplorerView />}
        </main>
      </div>

      <ItemDetailDrawer
        item={selectedItem}
        onClose={() => {
          setSelectedItem(null);
          setSummarizeError(null);
        }}
        onSummarizeItem={handleSummarizeItem}
        isSummarizing={isSummarizing}
        summarizeError={summarizeError}
      />
    </div>
  );
}
