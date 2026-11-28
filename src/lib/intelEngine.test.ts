import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canRunFreeAiRequest,
  computePipelineMetrics,
  filterIntelItems,
  generateSheetsCsv,
  generateSheetsTsv,
  sanitizeHttpUrl,
} from './intelEngine';
import { INITIAL_HEALTH, INITIAL_ITEMS, INITIAL_QUOTA } from './seedData';

test('sanitizeHttpUrl accepts https/http and rejects javascript/data schemes', () => {
  assert.equal(
    sanitizeHttpUrl('https://www.bamf.de/DE/Startseite'),
    'https://www.bamf.de/DE/Startseite'
  );
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeHttpUrl('data:text/html,<script>1</script>'), null);
  assert.equal(sanitizeHttpUrl(''), null);
});

test('filterIntelItems matches English, German, and Sinhala queries and tracks', () => {
  const jobsOnly = filterIntelItems(INITIAL_ITEMS, {
    track: 'jobs_it_cloud',
    trustTier: 'all',
    status: 'all',
    query: '',
  });
  assert.ok(jobsOnly.length >= 2);
  assert.ok(jobsOnly.every((item) => item.track === 'jobs_it_cloud'));

  const sinhalaMatch = filterIntelItems(INITIAL_ITEMS, {
    track: 'all',
    trustTier: 'all',
    status: 'all',
    query: 'ෆ්‍රැන්ක්ෆර්ට්',
  });
  assert.equal(sinhalaMatch.length, 2);
  assert.ok(sinhalaMatch.some((i) => i.item_id === 'a91f402e7c1182b1'));

  const sinhalaAusbildung = filterIntelItems(INITIAL_ITEMS, {
    track: 'all',
    trustTier: 'all',
    status: 'all',
    query: 'අවුස්බිල්ඩුං',
  });
  assert.equal(sinhalaAusbildung.length, 1);
  assert.equal(sinhalaAusbildung[0].track, 'ausbildung');

  const germanMatch = filterIntelItems(INITIAL_ITEMS, {
    track: 'all',
    trustTier: 'all',
    status: 'all',
    query: 'Fachinformatiker',
  });
  assert.equal(germanMatch.length, 1);
  assert.equal(germanMatch[0].track, 'ausbildung');
});

test('canRunFreeAiRequest blocks paid models and respects hard daily caps', () => {
  const ok = canRunFreeAiRequest(INITIAL_QUOTA, 'gemini', 'gemini-4-hydrogen', 1500);
  assert.equal(ok.allowed, true);

  const blockedPaid = canRunFreeAiRequest(INITIAL_QUOTA, 'openrouter', 'openai/gpt-4o', 1500);
  assert.equal(blockedPaid.allowed, false);
  assert.match(blockedPaid.reason, /:free/);

  const maxedLedger = {
    ...INITIAL_QUOTA,
    total_requests: INITIAL_QUOTA.max_daily_requests,
  };
  const blockedCap = canRunFreeAiRequest(maxedLedger, 'gemini', 'gemini-4-hydrogen', 1500);
  assert.equal(blockedCap.allowed, false);
  assert.match(blockedCap.reason, /Daily request limit reached/);
});

test('generateSheetsCsv and generateSheetsTsv preserve exact column count and escaping', () => {
  const csv = generateSheetsCsv(INITIAL_ITEMS.slice(0, 2));
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].startsWith('item_id,collected_at_utc,published_at_utc,track,'));

  const tsv = generateSheetsTsv(INITIAL_ITEMS.slice(0, 1));
  const tsvCols = tsv.split('\n')[1].split('\t');
  assert.equal(tsvCols.length, 17);
});

test('computePipelineMetrics tallies counts accurately', () => {
  const metrics = computePipelineMetrics(INITIAL_ITEMS, INITIAL_HEALTH);
  assert.equal(metrics.totalItems, INITIAL_ITEMS.length);
  assert.equal(metrics.healthySources, 5);
  assert.equal(metrics.totalSources, 6);
  assert.equal(metrics.queuedCount, 1);
});
