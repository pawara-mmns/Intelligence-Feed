import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { BLUEPRINT_FILES, INITIAL_HEALTH, INITIAL_ITEMS, INITIAL_QUEUE, INITIAL_QUOTA } from './src/lib/seedData';
import { canRunFreeAiRequest } from './src/lib/intelEngine';
import type { IntelItem, QueueEntry, QuotaLedger, SourceHealthRecord } from './src/lib/types';

const execFileAsync = promisify(execFile);
const ROOT_DIR = path.resolve(process.cwd());
const ALLOWED_BLUEPRINT_PATHS = new Set(BLUEPRINT_FILES.map((f) => f.path));

// In-memory runtime ledger synchronized with disk state when available
let runtimeQuota: QuotaLedger = { ...INITIAL_QUOTA, providers: { ...INITIAL_QUOTA.providers } };

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function safeReadJson<T>(relativePath: string, fallback: T): T {
  try {
    const full = path.resolve(ROOT_DIR, relativePath);
    if (!full.startsWith(ROOT_DIR + path.sep) || !fs.existsSync(full)) {
      return fallback;
    }
    return JSON.parse(fs.readFileSync(full, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasGemini = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      status: 'ok',
      geminiConfigured: hasGemini,
      allowPaidFallback: false,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/bootstrap', (_req, res) => {
    const sampleItems = safeReadJson<IntelItem[]>('sample_output/germany_intel_sample.json', INITIAL_ITEMS);
    const sampleHealth = safeReadJson<SourceHealthRecord[]>(
      'sample_output/source_health_sample.json',
      INITIAL_HEALTH
    );
    const diskQueue = safeReadJson<QueueEntry[]>('state/unprocessed_queue.json', INITIAL_QUEUE);

    res.json({
      items: sampleItems.length > 0 ? sampleItems : INITIAL_ITEMS,
      health: sampleHealth.length > 0 ? sampleHealth : INITIAL_HEALTH,
      quota: runtimeQuota,
      queue: diskQueue.length > 0 ? diskQueue : INITIAL_QUEUE,
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  app.post('/api/pipeline/run', async (_req, res) => {
    try {
      const { stdout } = await execFileAsync(
        'python3',
        [
          '-m',
          'pipeline.run_pipeline',
          '--mode',
          'dry-run',
          '--state-dir',
          'state',
          '--output-dir',
          'sample_output',
        ],
        {
          cwd: ROOT_DIR,
          timeout: 35000,
          maxBuffer: 2 * 1024 * 1024,
        }
      );

      const runSummary = JSON.parse(stdout);
      const latestItems = safeReadJson<IntelItem[]>('sample_output/germany_intel_latest.json', []);
      const latestHealth = safeReadJson<SourceHealthRecord[]>('sample_output/source_health_latest.json', []);

      res.json({
        ok: true,
        summary: runSummary,
        newItems: latestItems,
        health: latestHealth,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Pipeline collector execution failed.';
      res.status(502).json({
        ok: false,
        error: `Live collector execution encountered an upstream or network error: ${message}`,
      });
    }
  });

  app.post('/api/summarize', async (req, res) => {
    const body = req.body as Partial<IntelItem> | undefined;
    if (!body || typeof body.title !== 'string' || typeof body.raw_excerpt !== 'string') {
      res.status(400).json({ error: 'Missing required fields: title and raw_excerpt.' });
      return;
    }

    const model = 'gemini-4-hydrogen';
    const check = canRunFreeAiRequest(runtimeQuota, 'gemini', model, 1400);
    if (!check.allowed) {
      runtimeQuota.queued_overflow += 1;
      res.status(429).json({
        error: check.reason,
        quota: runtimeQuota,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in server secrets. Configure GEMINI_API_KEY in Settings > Secrets to run live Gemini summaries.',
      });
      return;
    }

    try {
      const prompt = [
        `Track: ${body.track ?? 'visa_immigration'}`,
        `Source: ${body.source_name ?? 'Official / Public Source'}`,
        `Location: ${body.location ?? 'Germany'}`,
        `Title: ${body.title.slice(0, 300)}`,
        `Excerpt: ${body.raw_excerpt.slice(0, 1200)}`,
        `Provenance URL: ${body.provenance_url ?? ''}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a precise analyst for the Germany Intelligence Hub covering Germany IT/Networking/Cloud/Data Center jobs, Ausbildung, Visa/Immigration (Chancenkarte, EU Blue Card), Au Pair, and German language learning. Summarize strictly from the provided source text without inventing facts. Provide natural English, German, and Unicode Sinhala summaries (2 concise sentences each) and 2-3 factual takeaways.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary_en: { type: Type.STRING },
              summary_de: { type: Type.STRING },
              summary_si: { type: Type.STRING },
              key_takeaways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              action_deadline: { type: Type.STRING, nullable: true },
            },
            required: ['summary_en', 'summary_de', 'summary_si', 'key_takeaways'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        summary_en: string;
        summary_de: string;
        summary_si: string;
        key_takeaways: string[];
        action_deadline?: string | null;
      };

      const tokensUsed = response.usageMetadata?.totalTokenCount ?? 1100;
      runtimeQuota = {
        ...runtimeQuota,
        total_requests: runtimeQuota.total_requests + 1,
        total_tokens: runtimeQuota.total_tokens + tokensUsed,
        providers: {
          ...runtimeQuota.providers,
          gemini: {
            requests: (runtimeQuota.providers.gemini?.requests ?? 0) + 1,
            tokens: (runtimeQuota.providers.gemini?.tokens ?? 0) + tokensUsed,
          },
        },
        updated_at_utc: new Date().toISOString(),
      };

      res.json({
        ok: true,
        provider: 'gemini',
        model,
        tokensUsed,
        quota: runtimeQuota,
        result: parsed,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gemini request failed.';
      res.status(502).json({
        error: `Gemini API call failed: ${message}`,
      });
    }
  });

  app.get('/api/files', (req, res) => {
    const requestedPath = typeof req.query.path === 'string' ? req.query.path.trim() : '';
    if (!requestedPath) {
      res.json({ files: BLUEPRINT_FILES });
      return;
    }

    if (!ALLOWED_BLUEPRINT_PATHS.has(requestedPath)) {
      res.status(403).json({ error: 'Requested file path is outside the allowlisted project blueprint.' });
      return;
    }

    const resolved = path.resolve(ROOT_DIR, requestedPath);
    if (!resolved.startsWith(ROOT_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Blueprint file not found.' });
      return;
    }

    const content = fs.readFileSync(resolved, 'utf-8');
    res.json({ path: requestedPath, content });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Germany Intelligence Hub running on http://0.0.0.0:${port}`);
  });
}

createApp();
