/**
 * Non-destructive 2027 Nigerian Presidential Election poll & INEC update discovery script.
 *
 * - Never overwrites verified entries in data/election2027Data.json.
 * - Never fabricates poll numbers.
 * - Saves newly discovered candidates to data/pending2027.json with status: "Needs Review".
 * - Works locally (`npm run fetch-polls`) and in GitHub Actions.
 * - Optional env vars: TAVILY_API_KEY, NEWS_API_KEY (zero hardcoded keys).
 */

import crypto from "crypto";
import { readFile, writeFile } from "fs/promises";
import path from "path";

type DiscoverySource = "RSS" | "Tavily" | "NewsAPI";

interface PendingUpdateItem {
  id: string;
  kind: "poll" | "inec_update";
  title: string;
  pollsterOrSource: string;
  publishDate: string;
  dateAdded: string;
  sourceUrl: string;
  summary: string;
  status: "Needs Review";
  discoveredVia: DiscoverySource;
  suggestedSampleSize?: number | null;
  suggestedMethodology?: string;
}

interface PendingStore {
  lastCheckedAt: string | null;
  items: PendingUpdateItem[];
  dismissedUrls: string[];
}

interface ExistingPoll {
  sourceUrl?: string;
}

interface Election2027File {
  polls: ExistingPoll[];
}

const ROOT = process.cwd();
const ELECTION_2027_PATH = path.join(ROOT, "data", "election2027Data.json");
const PENDING_PATH = path.join(ROOT, "data", "pending2027.json");

const RSS_FEEDS: { name: string; url: string }[] = [
  {
    name: "Google News (2027 Nigeria Polls)",
    url: "https://news.google.com/rss/search?q=Nigeria+2027+presidential+poll+OR+survey+SBM+OR+NOIPolls+OR+Stears+OR+Nextier+OR+Yiaga&hl=en-NG&gl=NG&ceid=NG:en",
  },
  {
    name: "Google News (INEC 2027 Voter Register)",
    url: "https://news.google.com/rss/search?q=INEC+2027+voter+register+OR+PVC+OR+turnout+Nigeria&hl=en-NG&gl=NG&ceid=NG:en",
  },
  {
    name: "SBM Intelligence",
    url: "https://www.sbmintel.com/feed/",
  },
  {
    name: "Premium Times",
    url: "https://www.premiumtimesng.com/feed",
  },
  {
    name: "Channels TV",
    url: "https://www.channelstv.com/feed/",
  },
];

const RELEVANT_RE =
  /(2027|presidential|election|inec|voter\s*register|pvc|turnout|voting\s*intent)/i;
const POLL_OR_INEC_RE =
  /(poll|survey|sentiment\s*tracker|vst|nvis|noipolls|anap|sbm\s*intelligence|stears|nextier|yiaga|inec|voter\s*register|registered\s*voters|turnout)/i;
const BLOCKLIST_RE = /(kalshi|polymarket|betting|odds|crypto|soccer|football|afcon|nollywood)/i;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    u.hash = "";
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
      u.searchParams.delete(k);
    }
    return u.toString().replace(/\/$/, "");
  } catch {
    return raw.trim();
  }
}

function stripHtml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseIsoDate(raw?: string): string {
  if (!raw) return todayIso();
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return todayIso();
  return new Date(ts).toISOString().slice(0, 10);
}

function extractSampleSize(text: string): number | null {
  const m = text.match(/\b(?:n\s*=\s*|sample(?:d| size of)?\s+)(\d{1,3}(?:,\d{3})+|\d{3,5})\b/i);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) && n >= 200 && n <= 200_000 ? n : null;
}

function classifyKind(text: string): "poll" | "inec_update" {
  if (/\b(inec|voter\s*register|pvc\s*collection|accreditation|biometric|cvr)\b/i.test(text) && !/\b(poll|survey|sentiment\s*tracker|vst)\b/i.test(text)) {
    return "inec_update";
  }
  return "poll";
}

function isRelevant(title: string, summary: string): boolean {
  const combined = `${title} ${summary}`;
  if (BLOCKLIST_RE.test(combined)) return false;
  return RELEVANT_RE.test(combined) && POLL_OR_INEC_RE.test(combined);
}

function parseRssItems(xml: string, feedName: string): PendingUpdateItem[] {
  const items: PendingUpdateItem[] = [];
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];

  for (const block of blocks) {
    const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    const linkRaw = block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] ?? "";
    const descRaw = block.match(/<description>([\s\S]*?)<\/description>/i)?.[1] ?? "";
    const pubRaw = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? "";
    const sourceRaw = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] ?? "";

    const title = stripHtml(titleRaw);
    const link = stripHtml(linkRaw);
    const summary = stripHtml(descRaw).slice(0, 280);
    const source = stripHtml(sourceRaw) || feedName;

    if (!title || !/^https?:\/\//i.test(link)) continue;
    if (!isRelevant(title, summary)) continue;

    const hash = crypto.createHash("sha1").update(normalizeUrl(link)).digest("hex").slice(0, 10);
    items.push({
      id: `pend-${hash}`,
      kind: classifyKind(`${title} ${summary}`),
      title,
      pollsterOrSource: source,
      publishDate: parseIsoDate(pubRaw),
      dateAdded: todayIso(),
      sourceUrl: link,
      summary: summary || title,
      status: "Needs Review",
      discoveredVia: "RSS",
      suggestedSampleSize: extractSampleSize(`${title} ${summary}`),
    });
  }

  return items;
}

async function fetchRssCandidates(): Promise<PendingUpdateItem[]> {
  const found: PendingUpdateItem[] = [];
  for (const feed of RSS_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: { "User-Agent": "TheNaijaLedger-PollBot/1.0 (+https://github.com)" },
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) {
        console.log(`[RSS] Skipped ${feed.name} (HTTP ${res.status})`);
        continue;
      }
      const xml = await res.text();
      const parsed = parseRssItems(xml, feed.name);
      console.log(`[RSS] ${feed.name}: ${parsed.length} relevant item(s)`);
      found.push(...parsed);
    } catch (err) {
      console.log(`[RSS] Failed ${feed.name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return found;
}

async function fetchTavilyCandidates(apiKey: string): Promise<PendingUpdateItem[]> {
  const queries = [
    "Nigeria 2027 presidential election poll survey SBM OR NOIPolls OR Stears OR Nextier OR Yiaga 2026",
    "INEC Nigeria 2027 voter register PVC turnout official announcement 2026",
  ];
  const found: PendingUpdateItem[] = [];

  for (const query of queries) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          search_depth: "basic",
          max_results: 8,
          include_answer: false,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) {
        console.log(`[Tavily] HTTP ${res.status}`);
        continue;
      }
      const json = (await res.json()) as {
        results?: { title?: string; url?: string; content?: string; published_date?: string }[];
      };
      for (const r of json.results ?? []) {
        const title = (r.title ?? "").trim();
        const url = (r.url ?? "").trim();
        const summary = (r.content ?? "").trim().slice(0, 280);
        if (!title || !/^https?:\/\//i.test(url) || !isRelevant(title, summary)) continue;
        const hash = crypto.createHash("sha1").update(normalizeUrl(url)).digest("hex").slice(0, 10);
        found.push({
          id: `pend-${hash}`,
          kind: classifyKind(`${title} ${summary}`),
          title,
          pollsterOrSource: new URL(url).hostname.replace(/^www\./, ""),
          publishDate: parseIsoDate(r.published_date),
          dateAdded: todayIso(),
          sourceUrl: url,
          summary: summary || title,
          status: "Needs Review",
          discoveredVia: "Tavily",
          suggestedSampleSize: extractSampleSize(`${title} ${summary}`),
        });
      }
    } catch (err) {
      console.log(`[Tavily] Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return found;
}

async function fetchNewsApiCandidates(apiKey: string): Promise<PendingUpdateItem[]> {
  const found: PendingUpdateItem[] = [];
  const url =
    "https://newsapi.org/v2/everything?" +
    new URLSearchParams({
      q: '("Nigeria 2027" AND (poll OR survey OR INEC OR "voter register"))',
      language: "en",
      sortBy: "publishedAt",
      pageSize: "15",
    }).toString();

  try {
    const res = await fetch(url, {
      headers: { "X-Api-Key": apiKey },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      console.log(`[NewsAPI] HTTP ${res.status}`);
      return found;
    }
    const json = (await res.json()) as {
      articles?: {
        title?: string;
        url?: string;
        description?: string;
        publishedAt?: string;
        source?: { name?: string };
      }[];
    };
    for (const a of json.articles ?? []) {
      const title = (a.title ?? "").trim();
      const link = (a.url ?? "").trim();
      const summary = (a.description ?? "").trim().slice(0, 280);
      if (!title || !/^https?:\/\//i.test(link) || !isRelevant(title, summary)) continue;
      const hash = crypto.createHash("sha1").update(normalizeUrl(link)).digest("hex").slice(0, 10);
      found.push({
        id: `pend-${hash}`,
        kind: classifyKind(`${title} ${summary}`),
        title,
        pollsterOrSource: a.source?.name || new URL(link).hostname.replace(/^www\./, ""),
        publishDate: parseIsoDate(a.publishedAt),
        dateAdded: todayIso(),
        sourceUrl: link,
        summary: summary || title,
        status: "Needs Review",
        discoveredVia: "NewsAPI",
        suggestedSampleSize: extractSampleSize(`${title} ${summary}`),
      });
    }
  } catch (err) {
    console.log(`[NewsAPI] Error: ${err instanceof Error ? err.message : String(err)}`);
  }
  return found;
}

async function main() {
  const electionRaw = await readFile(ELECTION_2027_PATH, "utf-8");
  const electionData = JSON.parse(electionRaw) as Election2027File;

  let store: PendingStore = { lastCheckedAt: null, items: [], dismissedUrls: [] };
  try {
    const raw = await readFile(PENDING_PATH, "utf-8");
    store = JSON.parse(raw) as PendingStore;
    if (!Array.isArray(store.items)) store.items = [];
    if (!Array.isArray(store.dismissedUrls)) store.dismissedUrls = [];
  } catch {
    // Initialize fresh store if missing
  }

  const knownUrls = new Set<string>([
    ...electionData.polls.map((p) => normalizeUrl(p.sourceUrl ?? "")).filter(Boolean),
    ...store.items.map((i) => normalizeUrl(i.sourceUrl)).filter(Boolean),
    ...store.dismissedUrls.map((u) => normalizeUrl(u)).filter(Boolean),
  ]);

  const candidates: PendingUpdateItem[] = [];
  candidates.push(...(await fetchRssCandidates()));

  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  if (tavilyKey) {
    console.log("[Tavily] TAVILY_API_KEY detected — querying Tavily Search API...");
    candidates.push(...(await fetchTavilyCandidates(tavilyKey)));
  }

  const newsApiKey = process.env.NEWS_API_KEY?.trim();
  if (newsApiKey) {
    console.log("[NewsAPI] NEWS_API_KEY detected — querying NewsAPI...");
    candidates.push(...(await fetchNewsApiCandidates(newsApiKey)));
  }

  const newlyAdded: PendingUpdateItem[] = [];
  for (const c of candidates) {
    const key = normalizeUrl(c.sourceUrl);
    if (!key || knownUrls.has(key)) continue;
    knownUrls.add(key);
    newlyAdded.push(c);
  }

  // Only update file if new items were discovered (prevents noisy empty commits in GitHub Actions)
  if (newlyAdded.length === 0) {
    console.log("No new 2027 poll or INEC updates discovered. data/pending2027.json unchanged.");
    return;
  }

  const sortedAll = [...newlyAdded, ...store.items]
    .sort((a, b) => b.publishDate.localeCompare(a.publishDate))
    .slice(0, 15);

  const nextStore: PendingStore = {
    lastCheckedAt: new Date().toISOString(),
    items: sortedAll,
    dismissedUrls: store.dismissedUrls,
  };

  await writeFile(PENDING_PATH, JSON.stringify(nextStore, null, 2) + "\n", "utf-8");
  console.log(`Saved ${sortedAll.length} newest pending update(s) (${newlyAdded.length} discovered) to data/pending2027.json.`);
}

main().catch((err) => {
  console.error("Poll discovery failed:", err);
  process.exit(1);
});
