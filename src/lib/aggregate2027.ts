import { CANDIDATE_IDS, emptyShares, type Shares } from "@/data/candidates";
import { RESULTS_2023 } from "@/data/inec";
import { POLLS_2027, type Poll2027 } from "@/data/polls2027";
import { ZONE_RESULTS_2023 } from "@/data/states2023";
import { ZONES, type Zone } from "@/data/zones";
import { isoToTs } from "./format";
import { normalize } from "./stats";

const DAY = 86_400_000;
const HALF_LIFE_DAYS = 30;
const WINDOW_DAYS = 150;

export const SORTED_POLLS_2027: Poll2027[] = [...POLLS_2027].sort(
  (a, b) => isoToTs(b.publishedDate) - isoToTs(a.publishedDate),
);

export const LATEST_POLL_DATE = SORTED_POLLS_2027[0]?.publishedDate ?? "2026-01-01";

/**
 * Recency- and sample-weighted polling average as of a given timestamp.
 * weight = 0.5^(age / half-life) × √(n / 1000)
 */
export function averageAt(ts: number, polls: Poll2027[] = POLLS_2027): Shares | null {
  const out = emptyShares();
  let wSum = 0;
  for (const p of polls) {
    const age = (ts - isoToTs(p.publishedDate)) / DAY;
    if (age < 0 || age > WINDOW_DAYS) continue;
    const w = Math.pow(0.5, age / HALF_LIFE_DAYS) * Math.sqrt(p.sampleSize / 1000);
    const n = normalize(p.shares);
    for (const id of CANDIDATE_IDS) out[id] += n[id] * w;
    wSum += w;
  }
  if (!wSum) return null;
  for (const id of CANDIDATE_IDS) out[id] /= wSum;
  return out;
}

const latestTs = isoToTs(LATEST_POLL_DATE);
export const CURRENT_AVERAGE: Shares = averageAt(latestTs) ?? emptyShares();
export const AVERAGE_30D_AGO: Shares = averageAt(latestTs - 30 * DAY) ?? CURRENT_AVERAGE;

export type TrendPoint = { t: number } & Record<string, number | null>;

export function trendSeries(): TrendPoint[] {
  return [...SORTED_POLLS_2027].reverse().map((p) => {
    const t = isoToTs(p.publishedDate);
    const avg = averageAt(t) ?? emptyShares();
    const raw = normalize(p.shares);
    const pt: TrendPoint = { t };
    for (const id of CANDIDATE_IDS) {
      pt[id] = Number(avg[id].toFixed(2));
      pt[`${id}_poll`] = Number(raw[id].toFixed(2));
    }
    return pt;
  });
}

/** Modelled regional estimate: proportional swing from 2023 zone results. */
export function regionalEstimate(avg: Shares = CURRENT_AVERAGE): Record<Zone, Shares> {
  const nat = normalize(RESULTS_2023);
  const out = {} as Record<Zone, Shares>;
  for (const z of ZONES) {
    const base = normalize(ZONE_RESULTS_2023[z].shares);
    const est = emptyShares();
    for (const id of CANDIDATE_IDS) est[id] = base[id] * (avg[id] / nat[id]);
    out[z] = normalize(est);
  }
  return out;
}

export function isFreshPoll(p: Poll2027, days = 21): boolean {
  return latestTs - isoToTs(p.publishedDate) <= days * DAY;
}
