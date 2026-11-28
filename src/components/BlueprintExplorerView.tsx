import { useEffect, useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import { BLUEPRINT_FILES } from '../lib/seedData';

export function BlueprintExplorerView() {
  const [selectedPath, setSelectedPath] = useState<string>(BLUEPRINT_FILES[0].path);
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/files?path=${encodeURIComponent(selectedPath)}`)
      .then(async (res) => {
        const data = (await res.json()) as { content?: string; error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? 'Failed to load blueprint file.');
        }
        if (active) {
          setContent(data.content ?? '');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to read file.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedPath]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const selectedMeta = BLUEPRINT_FILES.find((f) => f.path === selectedPath);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Python Pipeline &amp; GitHub Actions Blueprint
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          Inspect the live project files created in this repository—ready to push to GitHub for
          free scheduled 6-hour cloud execution without any local GPU or paid services.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div
          aria-label="Project blueprint files"
          className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100 max-h-[640px] overflow-y-auto"
        >
          {BLUEPRINT_FILES.map((file) => {
            const active = file.path === selectedPath;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                aria-current={active ? 'true' : undefined}
                className={`w-full text-left px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-blue-700 ${
                  active ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileText
                    className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`}
                  />
                  <span className="font-mono text-xs font-medium truncate">{file.path}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">{file.description}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 flex flex-col min-w-0">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-slate-900 truncate">
                {selectedPath}
              </p>
              {selectedMeta && (
                <p className="text-xs text-slate-500 truncate">{selectedMeta.category}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              disabled={loading || !content}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy File'}</span>
            </button>
          </div>

          <div className="flex-1 bg-slate-950 text-slate-100 p-4 overflow-auto max-h-[580px]">
            {loading ? (
              <p className="text-xs font-mono text-slate-400">Loading {selectedPath}...</p>
            ) : error ? (
              <p className="text-xs font-mono text-red-400">{error}</p>
            ) : (
              <pre className="text-xs font-mono leading-relaxed whitespace-pre overflow-x-auto">
                {content}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
