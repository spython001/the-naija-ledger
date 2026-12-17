import raw2027 from "@data/election2027Data.json";
import { ZONES, type Zone } from "@/data/zones";
import type { Election2027Data, Poll2027Record, Ticket2027, VoterStats2027 } from "@/types/election";
import { baseline2023NationalShare, baseline2023ZoneShare } from "./election2023";
import { isoToTs } from "./format";

export const INITIAL_ELECTION_2027 = raw2027 as unknown as Election2027Data;

const DAY = 86_400_000;
const HALF_LIFE_DAYS = 45;
const WINDOW_DAYS = 240;

export function computeTurnout2027(stats: VoterStats2027) {
  const reg = stats.totalRegisteredVoters;
  const cast = stats.totalVotesCast;
  const uncastMargin =
    stats.uncastMargin != null ? stats.uncastMargin : reg != null && cast != null ? reg - cast : null;
  const turnoutPct = reg != null && cast != null && reg > 0 ? (cast / reg) * 100 : null;
  return { registered: reg, cast, uncastMargin, turnoutPct };
}

export function sortPolls2027(polls: Poll2027Record[]): Poll2027Record[] {
  return [...polls].sort((a, b) => isoToTs(b.publishDate) - isoToTs(a.publishDate));
}

export function latestPollDate2027(polls: Poll2027Record[]): string {
  return sortPolls2027(polls)[0]?.publishDate ?? "2026-01-01";
}

/** Most recent date across all 2027 polls (publishDate / dateAdded) and INEC voterStats.lastUpdated. */
export function latestUpdateDate2027(data: Election2027Data): string {
  const candidates: string[] = [];
  for (const p of data.polls) {
    if (p.publishDate) candidates.push(p.publishDate);
    if (p.dateAdded) candidates.push(p.dateAdded);
  }
  if (data.voterStats.lastUpdated) candidates.push(data.voterStats.lastUpdated);
  if (candidates.length === 0) return "2026-01-01";
  return candidates.sort((a, b) => isoToTs(b) - isoToTs(a))[0];
}

export function normalizePredictions(predictions: Record<string, number>, ticketIds: string[]): Record<string, number> {
  const total = ticketIds.reduce((a, id) => a + Math.max(0, predictions[id] ?? 0), 0) || 1;
  const out: Record<string, number> = {};
  for (const id of ticketIds) out[id] = (Math.max(0, predictions[id] ?? 0) / total) * 100;
  return out;
}

export function average2027At(data: Election2027Data, ts: number): Record<string, number> | null {
  const ids = data.tickets.map((t) => t.id);
  const out: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  let wSum = 0;

  for (const p of data.polls) {
    const age = (ts - isoToTs(p.publishDate)) / DAY;
    if (age < 0 || age > WINDOW_DAYS) continue;
    const w = Math.pow(0.5, age / HALF_LIFE_DAYS) * Math.sqrt(Math.max(100, p.sampleSize) / 1000);
    const norm = normalizePredictions(p.predictions, ids);
    for (const id of ids) out[id] += norm[id] * w;
    wSum += w;
  }

  if (!wSum) return null;
  for (const id of ids) out[id] /= wSum;
  return out;
}

export function currentAverage2027(data: Election2027Data): Record<string, number> {
  const ids = data.tickets.map((t) => t.id);
  const latest = isoToTs(latestPollDate2027(data.polls));
  return average2027At(data, latest) ?? Object.fromEntries(ids.map((id) => [id, 0]));
}

export function average30dAgo2027(data: Election2027Data): Record<string, number> {
  const latest = isoToTs(latestPollDate2027(data.polls));
  return average2027At(data, latest - 30 * DAY) ?? currentAverage2027(data);
}

export function rankedTickets(tickets: Ticket2027[], shares: Record<string, number>): Ticket2027[] {
  return [...tickets].sort((a, b) => (shares[b.id] ?? 0) - (shares[a.id] ?? 0));
}

export type TrendPoint2027 = { t: number } & Record<string, number | null>;

export function trendSeries2027(data: Election2027Data): TrendPoint2027[] {
  const ids = data.tickets.map((t) => t.id);
  return [...sortPolls2027(data.polls)].reverse().map((p) => {
    const t = isoToTs(p.publishDate);
    const avg = average2027At(data, t) ?? Object.fromEntries(ids.map((id) => [id, 0]));
    const raw = normalizePredictions(p.predictions, ids);
    const pt: TrendPoint2027 = { t };
    for (const id of ids) {
      pt[id] = Number((avg[id] ?? 0).toFixed(2));
      pt[`${id}_poll`] = Number((raw[id] ?? 0).toFixed(2));
    }
    return pt;
  });
}

/**
 * Modelled regional breakdown for 2027 tickets.
 * Uses each ticket's `baseline2023CombinedKeys` (e.g. NDC -> LP + NNPP) to scale 2023 zonal bases
 * proportionally to the current 2027 national polling average.
 */
export function regionalEstimate2027(data: Election2027Data): Record<Zone, Record<string, number>> {
  const avg = currentAverage2027(data);
  const ids = data.tickets.map((t) => t.id);
  const out = {} as Record<Zone, Record<string, number>>;

  for (const z of ZONES) {
    const raw: Record<string, number> = {};
    for (const ticket of data.tickets) {
      const natBase = baseline2023NationalShare(ticket.baseline2023CombinedKeys);
      const zoneBase = baseline2023ZoneShare(z, ticket.baseline2023CombinedKeys);
      if (natBase && natBase > 0 && zoneBase > 0) {
        raw[ticket.id] = zoneBase * ((avg[ticket.id] ?? 0) / natBase);
      } else {
        raw[ticket.id] = avg[ticket.id] ?? 0;
      }
    }
    out[z] = normalizePredictions(raw, ids);
  }
  return out;
}

export function ticketBaseline2023(ticket: Ticket2027): number | null {
  return baseline2023NationalShare(ticket.baseline2023CombinedKeys);
}
