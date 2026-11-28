import type {
  BlueprintFile,
  IntelItem,
  ProviderGuardSpec,
  QueueEntry,
  QuotaLedger,
  SourceAuditRow,
  SourceHealthRecord,
} from './types';

export const INITIAL_ITEMS: IntelItem[] = [
  {
    item_id: 'a91f402e7c1182b1',
    canonical_url: 'https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1000849201-S',
    provenance_url: 'https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1000849201-S',
    content_hash: '7c94fa2014c992108a31de02',
    source_id: 'arbeitsagentur_jobs',
    source_name: 'Bundesagentur für Arbeit Jobsuche',
    trust_tier: 'official',
    track: 'jobs_it_cloud',
    original_language: 'de',
    title: 'Data Center Network Engineer (BGP / Spine-Leaf / Linux) — Frankfurt am Main',
    raw_excerpt:
      'Betrieb und Erweiterung von Rechenzentrums-Backbones (BGP, EVPN-VXLAN, Fiber Optics) am Knoten Frankfurt (DE-CIX Umfeld). Englisch ausreichend, Deutsch A2/B1 von Vorteil. Unterstützung bei EU Blue Card.',
    relevance_score: 96,
    matched_keywords: ['data center', 'network engineer', 'bgp', 'linux', 'rechenzentrum'],
    summary_en:
      'Hyperscale colocation operator in Frankfurt (DE-CIX hub) is hiring a Data Center Network Engineer with BGP, EVPN-VXLAN, and Linux skills. English is the working language with EU Blue Card sponsorship available.',
    summary_de:
      'Ein Rechenzentrumsbetreiber im Raum Frankfurt (DE-CIX) sucht einen Data Center Network Engineer für BGP-, EVPN-VXLAN- und Linux-Infrastrukturen. Arbeitssprache ist Englisch; Unterstützung bei der Blauen Karte EU wird angeboten.',
    summary_si:
      'ජර්මනියේ ෆ්‍රැන්ක්ෆර්ට් (DE-CIX) දත්ත මධ්‍යස්ථානයක් සඳහා BGP, EVPN-VXLAN සහ Linux දැනුම ඇති Data Center Network Engineer වරයෙකු බඳවා ගැනේ. ඉංග්‍රීසි භාෂාවෙන් වැඩ කළ හැකි අතර EU Blue Card අනුග්‍රහය ද ලබා දේ.',
    key_takeaways: [
      'Frankfurt DE-CIX hub role; English working language',
      'Core stack: BGP, EVPN-VXLAN, fiber optics, Linux automation',
      'EU Blue Card relocation support indicated',
    ],
    location: 'Frankfurt am Main, Hessen',
    organization: 'MainCore Colocation GmbH',
    action_deadline: '2026-12-20',
    ai_provider: 'gemini',
    ai_model: 'gemini-4-hydrogen',
    processing_status: 'summarized',
    published_at_utc: '2026-11-27T08:15:00Z',
    collected_at_utc: '2026-11-28T06:15:00Z',
  },
  {
    item_id: 'b42e819a3d0041c9',
    canonical_url: 'https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1000912445-S',
    provenance_url: 'https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1000912445-S',
    content_hash: '5d2911a0e8b3c14209fe7188',
    source_id: 'arbeitsagentur_jobs',
    source_name: 'Bundesagentur für Arbeit Jobsuche',
    trust_tier: 'official',
    track: 'jobs_it_cloud',
    original_language: 'en',
    title: 'Cloud Infrastructure & Kubernetes Engineer (AWS / Terraform) — Berlin',
    raw_excerpt:
      'Design and automate multi-region AWS and hybrid Linux cloud platforms, CI/CD pipelines, and zero-trust networking in Berlin. Open to international specialists eligible for German work visa.',
    relevance_score: 92,
    matched_keywords: ['cloud engineer', 'kubernetes', 'aws', 'linux', 'infrastructure engineer'],
    summary_en:
      'Berlin-based infrastructure team seeks a Cloud & Kubernetes Engineer experienced in AWS, Terraform, and Linux networking. Open to international applicants under Germany skilled worker visa pathways.',
    summary_de:
      'Ein Berliner Infrastrukturteam sucht einen Cloud- und Kubernetes-Engineer mit Erfahrung in AWS, Terraform und Linux-Netzwerken. Internationale Bewerber mit Anspruch auf ein deutsches Fachkräftevisum sind willkommen.',
    summary_si:
      'බර්ලින් නගරයේ තාක්ෂණික කණ්ඩායමක් AWS, Terraform සහ Kubernetes පළපුරුද්ද ඇති Cloud Infrastructure Engineer වරයෙකු සොයයි. ජර්මන් වෘත්තීය වීසා සඳහා සුදුසුකම් ලබන විදේශීය අයදුම්කරුවන්ට ද අයදුම් කළ හැකිය.',
    key_takeaways: [
      'Berlin hybrid role focused on AWS, Terraform, and Kubernetes',
      'Skilled worker visa / Blue Card pathway compatible',
    ],
    location: 'Berlin',
    organization: 'NordCloud Systems AG',
    action_deadline: '2026-12-31',
    ai_provider: 'gemini',
    ai_model: 'gemini-4-hydrogen',
    processing_status: 'summarized',
    published_at_utc: '2026-11-26T14:30:00Z',
    collected_at_utc: '2026-11-28T06:15:00Z',
  },
  {
    item_id: 'c77a190d5f4428e0',
    canonical_url: 'https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1000772310-A',
    provenance_url: 'https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1000772310-A',
    content_hash: '9a10c4d77e2b5411c8810aa3',
    source_id: 'arbeitsagentur_jobs',
    source_name: 'Bundesagentur für Arbeit Jobsuche',
    trust_tier: 'official',
    track: 'ausbildung',
    original_language: 'de',
    title: 'Ausbildung 2027: Fachinformatiker für Systemintegration (m/w/d) — München',
    raw_excerpt:
      '3-jährige duale Ausbildung im Bereich IT-Infrastruktur, Netzwerktechnik, Server-Virtualisierung und Cloud-Betrieb (IHK-Abschluss). Ausbildungsvergütung ab 1.250 EUR/Monat im 1. Jahr. Sprachniveau Deutsch B2 erforderlich.',
    relevance_score: 91,
    matched_keywords: ['ausbildung', 'fachinformatiker', 'systemintegration', 'ihk', 'it-infrastruktur'],
    summary_en:
      '3-year dual IHK Ausbildung in Munich for IT System Integration covering networking, virtualization, and cloud operations. Starting stipend is EUR 1,250/month; German B2 is required for vocational school.',
    summary_de:
      'Dreijährige duale IHK-Ausbildung zum Fachinformatiker für Systemintegration in München mit Fokus auf Netzwerktechnik und Cloud-Betrieb. Ausbildungsvergütung ab 1.250 EUR monatlich im ersten Jahr; Deutsch B2 erforderlich.',
    summary_si:
      'මියුනිච් නගරයේ වසර 3ක Fachinformatiker für Systemintegration (IT ජාලකරණ සහ ක්ලවුඩ්) IHK අවුස්බිල්ඩුං පුහුණු අවස්ථාවකි. පළමු වසරේ මාසික දීමනාව යුරෝ 1,250 ක් වන අතර ජර්මන් B2 මට්ටම අවශ්‍ය වේ.',
    key_takeaways: [
      'Dual IHK vocational training starting Autumn 2027 in Munich',
      'Monthly training allowance starts at EUR 1,250',
      'Requires German B2 for Berufsschule coursework',
    ],
    location: 'München, Bayern',
    organization: 'IsarNet IT-Services GmbH',
    action_deadline: '2027-02-28',
    ai_provider: 'gemini',
    ai_model: 'gemini-4-hydrogen',
    processing_status: 'summarized',
    published_at_utc: '2026-11-25T10:00:00Z',
    collected_at_utc: '2026-11-28T06:15:00Z',
  },
  {
    item_id: 'd108f3b21c6e9104',
    canonical_url: 'https://www.bamf.de/SharedDocs/Meldungen/DE/2026/chancenkarte-blaue-karte-update.html',
    provenance_url: 'https://www.bamf.de/SharedDocs/Meldungen/DE/2026/chancenkarte-blaue-karte-update.html',
    content_hash: '2e18bb904c33f001d28a7411',
    source_id: 'bamf_press_rss',
    source_name: 'BAMF Official Press Releases RSS',
    trust_tier: 'official',
    track: 'visa_immigration',
    original_language: 'de',
    title: 'BAMF Hinweis: Chancenkarte (§20a AufenthG) & Blaue Karte EU Gehaltsschwellen für IT-Fachkräfte',
    raw_excerpt:
      'Aktualisierte Übersicht zur Fachkräfteeinwanderung: IT-Spezialisten ohne Hochschulabschluss können die Blaue Karte EU mit nachgewiesener Berufserfahrung nutzen. Chancenkarte ermöglicht bis zu 12 Monate Arbeitsplatzsuche bei gesichertem Lebensunterhalt (Sperrkonto).',
    relevance_score: 95,
    matched_keywords: ['chancenkarte', 'blaue karte', 'fachkräfteeinwanderung', 'bamf', 'sperrkonto'],
    summary_en:
      'BAMF confirms updated Skilled Immigration guidance: experienced IT specialists without a formal university degree remain eligible for the EU Blue Card under bottleneck thresholds, while the Chancenkarte grants up to 12 months of job-seeking with blocked-account proof.',
    summary_de:
      'Das BAMF informiert über aktuelle Regelungen zur Fachkräfteeinwanderung: IT-Spezialisten mit einschlägiger Berufserfahrung erhalten Zugang zur Blauen Karte EU auch ohne Hochschulabschluss; die Chancenkarte ermöglicht bis zu 12 Monate Jobsuche mit Sperrkonto.',
    summary_si:
      'විශ්වවිද්‍යාල උපාධියක් නොමැති වුවද ප්‍රමාණවත් පළපුරුද්ද ඇති IT විශේෂඥයින්ට EU Blue Card සඳහා සුදුසුකම් ලැබිය හැකි බව BAMF තහවුරු කරයි. Chancenkarte වීසා මඟින් මාස 12ක් දක්වා රැකියා සෙවීමට අවස්ථාව ලැබේ (Sperrkonto අවශ්‍යයි).',
    key_takeaways: [
      'Experienced IT specialists qualify for EU Blue Card without a university degree',
      'Chancenkarte permits up to 12 months job search + 20h/week part-time work',
      'Verify degree status via anabin/ZAB before embassy appointment',
    ],
    location: 'Nationwide, Germany',
    organization: 'BAMF (Bundesamt für Migration und Flüchtlinge)',
    action_deadline: null,
    ai_provider: 'gemini',
    ai_model: 'gemini-4-hydrogen',
    processing_status: 'summarized',
    published_at_utc: '2026-11-27T11:20:00Z',
    collected_at_utc: '2026-11-28T06:15:00Z',
  },
  {
    item_id: 'e55c92b01a74d832',
    canonical_url: 'https://www.make-it-in-germany.com/en/visa-residence/types/other/au-pair',
    provenance_url: 'https://www.make-it-in-germany.com/en/visa-residence/types/other/au-pair',
    content_hash: '8f210bc93e7710a442d1980c',
    source_id: 'auswaertiges_amt_rss',
    source_name: 'Make it in Germany / Federal Foreign Office Guidance',
    trust_tier: 'official',
    track: 'au_pair',
    original_language: 'en',
    title: 'Au Pair in Germany: Official Visa Eligibility, A1 German, Pocket Money & Language Subsidy',
    raw_excerpt:
      'Applicants aged 18–26 with basic German (A1 Goethe/telc) can apply for an Au Pair stay of 6–12 months. Host families provide free board/lodging, EUR 280 monthly pocket money, health insurance, and EUR 70/month toward German courses.',
    relevance_score: 88,
    matched_keywords: ['au pair', 'german a1', 'host family germany', 'sprachkurs zuschuss'],
    summary_en:
      'Official portal outlines Germany Au Pair visa terms: ages 18–26, German A1 certificate required, 6–12 month stay with EUR 280/month pocket money plus EUR 70/month language course subsidy from the host family.',
    summary_de:
      'Offizielle Informationen zum Au-pair-Visum: Alter 18–26 Jahre, Deutschkenntnisse A1 erforderlich, Aufenthalt 6–12 Monate mit 280 EUR Taschengeld und 70 EUR monatlichem Sprachkurszuschuss durch die Gastfamilie.',
    summary_si:
      'ජර්මනියේ Au Pair වීසා සඳහා වයස අවුරුදු 18–26 අතර විය යුතු අතර ජර්මන් A1 සහතිකය අනිවාර්ය වේ. සත්කාරක පවුල විසින් නවාතැන්, ආහාර, මසකට යුරෝ 280ක දීමනාවක් සහ භාෂා පාඨමාලා සඳහා යුරෝ 70ක් ලබා දේ.',
    key_takeaways: [
      'Age limit: 18–26 at visa application time; German A1 required',
      'EUR 280/month pocket money + EUR 70/month language course allowance',
      'Max 30 hours/week childcare duties; prefer RAL-certified agencies',
    ],
    location: 'Nationwide, Germany',
    organization: 'Make it in Germany / Bundesagentur für Arbeit',
    action_deadline: null,
    ai_provider: 'gemini',
    ai_model: 'gemini-4-hydrogen',
    processing_status: 'summarized',
    published_at_utc: '2026-11-24T09:00:00Z',
    collected_at_utc: '2026-11-28T06:15:00Z',
  },
  {
    item_id: 'f39d440c8a129e77',
    canonical_url: 'https://www.dw.com/de/top-thema-rechenzentren-energie-und-fachkraefte-in-deutschland/a-70981234',
    provenance_url: 'https://www.dw.com/de/top-thema-rechenzentren-energie-und-fachkraefte-in-deutschland/a-70981234',
    content_hash: '1d49aa780f3c6201be558290',
    source_id: 'dw_learn_german_rss',
    source_name: 'Deutsche Welle Learn German RSS',
    trust_tier: 'official',
    track: 'german_learning',
    original_language: 'de',
    title: 'DW Top-Thema mit Vokabeln (B1): Neue Rechenzentren und Fachkräfte in Deutschland',
    raw_excerpt:
      'Kostenloses B1-Hörverstehen mit Manuskript, Glossar und Übungen zu Digitalisierung, Rechenzentren im Rhein-Main-Gebiet und Berufssprache für internationale IT-Kräfte.',
    relevance_score: 89,
    matched_keywords: ['top-thema', 'vokabeln', 'deutsch lernen', 'rechenzentrum', 'german b1'],
    summary_en:
      'Free Deutsche Welle B1 audio lesson with transcript and vocabulary glossary focused on Germany growing data center sector and workplace German for international IT professionals.',
    summary_de:
      'Kostenlose B1-Lektion der Deutschen Welle mit Audio, Manuskript und Vokabelhilfe zum Thema Rechenzentren im Rhein-Main-Gebiet und berufsbezogenes Deutsch für IT-Fachkräfte.',
    summary_si:
      'ජර්මනියේ දත්ත මධ්‍යස්ථාන සහ IT වෘත්තීය වචන මාලාව පිළිබඳ Deutsche Welle හි නොමිලේ B1 ජර්මන් භාෂා පාඩමකි. ශ්‍රව්‍ය පට, පිටපත් සහ වචන විවරණ මෙහි ඇතුළත් වේ.',
    key_takeaways: [
      'Free B1 listening + transcript + vocabulary drill',
      'Directly covers IT & data center workplace German vocabulary',
    ],
    location: 'Online / Germany',
    organization: 'Deutsche Welle',
    action_deadline: null,
    ai_provider: 'gemini',
    ai_model: 'gemini-4-hydrogen',
    processing_status: 'summarized',
    published_at_utc: '2026-11-27T07:00:00Z',
    collected_at_utc: '2026-11-28T06:15:00Z',
  },
  {
    item_id: 'g82b19a04e7731c5',
    canonical_url: 'https://news.ycombinator.com/item?id=42918402',
    provenance_url: 'https://news.ycombinator.com/item?id=42918402',
    content_hash: '4b88e2c190fa12349c7e6a01',
    source_id: 'last30days_hn_algolia',
    source_name: 'Hacker News (last30days free mode)',
    trust_tier: 'community',
    track: 'jobs_it_cloud',
    original_language: 'en',
    title: 'Ask HN: Relocating to Frankfurt/Berlin as a Network & Cloud Engineer on EU Blue Card',
    raw_excerpt:
      'Community thread comparing Frankfurt data center salaries, Berlin DevOps roles, Ausländerbehörde digital appointment queues, and German B1 vs English-only engineering teams.',
    relevance_score: 76,
    matched_keywords: ['network engineer', 'cloud engineer', 'data center', 'eu blue card', 'frankfurt'],
    summary_en:
      '[Queued for AI enrichment] Recent Hacker News thread within 30 days comparing Frankfurt data center compensation, Berlin cloud roles, and EU Blue Card timelines.',
    summary_de:
      '[In Warteschlange] Aktuelle Hacker-News-Diskussion (letzte 30 Tage) über Netzwerk- und Cloud-Stellen in Frankfurt/Berlin und Erfahrungen mit der Blauen Karte EU.',
    summary_si:
      '[AI පෝලිමේ ඇත] පසුගිය දින 30 තුළ Hacker News හි පළ වූ ෆ්‍රැන්ක්ෆර්ට්/බර්ලින් Network සහ Cloud රැකියා සහ EU Blue Card අත්දැකීම් සාකච්ඡාවකි.',
    key_takeaways: [
      'Collected via permitted keyless HN Algolia API (last30days-skill free mode)',
      'Cross-verify visa policy details against BAMF and Make it in Germany',
    ],
    location: 'Frankfurt / Berlin',
    organization: 'Hacker News Community',
    action_deadline: null,
    ai_provider: 'none',
    ai_model: 'none',
    processing_status: 'queued_quota',
    published_at_utc: '2026-11-26T19:45:00Z',
    collected_at_utc: '2026-11-28T06:15:00Z',
  },
];

export const INITIAL_HEALTH: SourceHealthRecord[] = [
  {
    run_id: 'run-sample-001',
    source_id: 'arbeitsagentur_jobs',
    source_name: 'Bundesagentur für Arbeit Jobsuche',
    adapter: 'arbeitsagentur',
    status: 'ok',
    http_status: 200,
    latency_ms: 482,
    fetched_count: 24,
    kept_count: 11,
    deduped_count: 13,
    error_message: null,
    checked_at_utc: '2026-11-28T06:15:02Z',
  },
  {
    run_id: 'run-sample-001',
    source_id: 'bamf_press_rss',
    source_name: 'BAMF Official Press Releases RSS',
    adapter: 'rss',
    status: 'ok',
    http_status: 200,
    latency_ms: 318,
    fetched_count: 8,
    kept_count: 4,
    deduped_count: 4,
    error_message: null,
    checked_at_utc: '2026-11-28T06:15:03Z',
  },
  {
    run_id: 'run-sample-001',
    source_id: 'dw_learn_german_rss',
    source_name: 'Deutsche Welle Learn German RSS',
    adapter: 'rss',
    status: 'ok',
    http_status: 200,
    latency_ms: 274,
    fetched_count: 16,
    kept_count: 6,
    deduped_count: 10,
    error_message: null,
    checked_at_utc: '2026-11-28T06:15:03Z',
  },
  {
    run_id: 'run-sample-001',
    source_id: 'gdelt_germany_doc',
    source_name: 'GDELT Doc API v2',
    adapter: 'gdelt',
    status: 'ok',
    http_status: 200,
    latency_ms: 640,
    fetched_count: 16,
    kept_count: 5,
    deduped_count: 11,
    error_message: null,
    checked_at_utc: '2026-11-28T06:15:04Z',
  },
  {
    run_id: 'run-sample-001',
    source_id: 'last30days_hn_algolia',
    source_name: 'Hacker News Algolia (last30days free)',
    adapter: 'hn_algolia',
    status: 'ok',
    http_status: 200,
    latency_ms: 215,
    fetched_count: 12,
    kept_count: 3,
    deduped_count: 9,
    error_message: null,
    checked_at_utc: '2026-11-28T06:15:05Z',
  },
  {
    run_id: 'run-sample-001',
    source_id: 'last30days_reddit_rss',
    source_name: 'Reddit Public RSS (last30days free subset)',
    adapter: 'reddit_rss',
    status: 'rate_limited',
    http_status: 429,
    latency_ms: 190,
    fetched_count: 0,
    kept_count: 0,
    deduped_count: 0,
    error_message:
      'HTTP 429 from www.reddit.com (shared cloud runner IP rate-limit; logged and skipped without bypass)',
    checked_at_utc: '2026-11-28T06:15:05Z',
  },
];

export const INITIAL_QUOTA: QuotaLedger = {
  usage_date: '2026-11-28',
  total_requests: 6,
  total_tokens: 8420,
  max_daily_requests: 40,
  max_daily_tokens: 120000,
  allow_paid_fallback: false,
  queued_overflow: 1,
  providers: {
    gemini: { requests: 6, tokens: 8420 },
  },
  updated_at_utc: '2026-11-28T06:15:08Z',
};

export const INITIAL_QUEUE: QueueEntry[] = [
  {
    item: INITIAL_ITEMS[6],
    reason: 'Deferred by per-run AI cap (re-processed automatically on next 6h GitHub Actions cycle)',
    attempts: 0,
    enqueued_at_utc: '2026-11-28T06:15:08Z',
  },
];

export const LAST30DAYS_AUDIT_MATRIX: SourceAuditRow[] = [
  {
    source: 'Bundesagentur für Arbeit Jobsuche',
    origin: 'Official German Federal Agency',
    mode: 'Integrated',
    costPolicy: 'Free (Public Client Header)',
    accessNotes:
      'Queries rest.arbeitsagentur.de/jobboerse/jobsuche-service with public header X-API-Key: jobboerse-jobsuche for Networking, Cloud, Data Center, and Ausbildung roles.',
  },
  {
    source: 'BAMF / Auswärtiges Amt / DW Learn German',
    origin: 'Official German Federal & Public Media RSS',
    mode: 'Integrated',
    costPolicy: 'Free (No Auth)',
    accessNotes:
      'Official XML/RSS feeds for migration press releases, consular updates, and Deutsche Welle B1 Top-Thema & slow-spoken German lessons.',
  },
  {
    source: 'GDELT Doc API v2 (ArtList JSON)',
    origin: 'Public Global News Index',
    mode: 'Integrated',
    costPolicy: 'Free (Keyless, 250 maxrecords)',
    accessNotes:
      'Monitors Germany Blue Card, Chancenkarte, Ausbildung, and Frankfurt/Berlin data center expansion signals across English and German news.',
  },
  {
    source: 'Hacker News Algolia API',
    origin: 'mvanhorn/last30days-skill Free Mode',
    mode: 'Integrated',
    costPolicy: 'Free (Keyless JSON API)',
    accessNotes:
      'Verified free upstream mode in last30days-skill. Filtered strictly to 30-day rolling window via created_at_i.',
  },
  {
    source: 'Reddit Public RSS (r/germany, r/de_EDV)',
    origin: 'mvanhorn/last30days-skill Free Subset',
    mode: 'Best-Effort',
    costPolicy: 'Free (Public RSS, Rate-Limited)',
    accessNotes:
      'Works without keys locally, but shared GitHub Actions IPs frequently receive HTTP 429/403. Adapter logs rate_limited health cleanly and never bypasses blocks.',
  },
  {
    source: 'X / Twitter, TikTok, Instagram, LinkedIn',
    origin: 'last30days-skill BYOK / Cookie / 3rd-Party',
    mode: 'Excluded',
    costPolicy: 'Requires Paid Keys or Cookies',
    accessNotes:
      'Excluded from automated cloud pipeline: requires browser session cookies, paid xAI/X API keys, or ScrapeCreators third-party scrapers.',
  },
];

export const PROVIDER_GUARD_SPECS: ProviderGuardSpec[] = [
  {
    id: 'gemini',
    name: 'Google Gemini API (Primary)',
    role: 'Primary',
    freeLimits: 'Free tier; local guard hard-capped at 40 RPD & 120,000 TPD',
    allowedModels: ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'],
    billingGuard: 'ALLOW_PAID_FALLBACK=false blocks paid-only models before dispatch',
  },
  {
    id: 'groq',
    name: 'Groq Free Tier',
    role: 'Optional Verified-Free Fallback',
    freeLimits: '30 RPM · 1,000 RPD · 200,000 TPD (guard caps at 200 RPD)',
    allowedModels: ['llama-3.1-8b-instant', 'qwen/qwen3-32b'],
    billingGuard: 'Only activates when GROQ_API_KEY is explicitly configured',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter :free Models',
    role: 'Optional Verified-Free Fallback',
    freeLimits: '20 RPM · 50 RPD on $0-credit accounts (guard caps at 40 RPD)',
    allowedModels: ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemma-3-27b-it:free'],
    billingGuard: 'Strict regex/suffix check rejects any model without ":free"',
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare Workers AI',
    role: 'Optional Verified-Free Fallback',
    freeLimits: '10,000 free Neurons/day resetting 00:00 UTC (guard caps at 8,000)',
    allowedModels: ['@cf/meta/llama-3.1-8b-instruct-fast'],
    billingGuard: 'Hard stops on HTTP 429 / error 4006; routes remainder to queue',
  },
];

export const BLUEPRINT_FILES: BlueprintFile[] = [
  {
    path: '.github/workflows/germany_hub_pipeline.yml',
    category: 'Workflow & Config',
    description: 'Scheduled 6-hour GitHub Actions cloud execution (Python 3.11, state cache, unit tests gate, zero GPU)',
  },
  {
    path: 'config/sources.yaml',
    category: 'Workflow & Config',
    description: 'Verified free-only collectors, DE/EN/SI keyword taxonomy, and excluded social platforms audit',
  },
  {
    path: 'config/pipeline.yaml',
    category: 'Workflow & Config',
    description: 'Schedule, deterministic filter thresholds, hard daily quota caps, and Google Sheets column contract',
  },
  {
    path: 'secrets.template.env',
    category: 'Workflow & Config',
    description: 'Blank secrets template for GitHub Actions and local .env (no hardcoded keys)',
  },
  {
    path: 'pipeline/collectors.py',
    category: 'Pipeline (Python)',
    description: 'Allowlisted HTTPS collectors (Arbeitsagentur, BAMF, DW, GDELT, HN Algolia, Reddit RSS) with backoff retries',
  },
  {
    path: 'pipeline/filters.py',
    category: 'Pipeline (Python)',
    description: 'URL canonicalization, SHA-256 content dedupe, DE/EN/SI language detection & deterministic scoring before AI',
  },
  {
    path: 'pipeline/quota_guard.py',
    category: 'Pipeline (Python)',
    description: 'Zero-billing provider/model allowlist, hard RPD/TPD ledger, and durable unprocessed JSON queue',
  },
  {
    path: 'pipeline/summarizer.py',
    category: 'Pipeline (Python)',
    description: 'Gemini primary + verified-free Groq/OpenRouter fallback producing trilingual EN/DE/SI JSON summaries',
  },
  {
    path: 'pipeline/sinks.py',
    category: 'Pipeline (Python)',
    description: 'Local CSV/JSON writer + optional Google Sheets, Supabase REST upsert, and Telegram high-priority alerts',
  },
  {
    path: 'pipeline/run_pipeline.py',
    category: 'Pipeline (Python)',
    description: 'CLI entrypoint supporting --mode dry-run|live and automatic queue draining',
  },
  {
    path: 'pipeline/tests/test_pipeline.py',
    category: 'Pipeline (Python)',
    description: '7 passing Python unittest cases covering dedupe, multilingual detection, quota blocks, and SSRF allowlists',
  },
  {
    path: 'schema/supabase_schema.sql',
    category: 'Schema & Output',
    description: 'Optional Supabase Free Tier (500 MB) PostgreSQL schema for intel_items, source_health_runs, quota & queue',
  },
  {
    path: 'sample_output/germany_intel_sheet.csv',
    category: 'Schema & Output',
    description: 'Sample Google Sheets compatible CSV export with provenance URLs and EN/DE/SI summaries',
  },
  {
    path: 'README.md',
    category: 'Documentation',
    description: 'Architecture, upstream verification matrix, limitations, and step-by-step deployment guide',
  },
];
