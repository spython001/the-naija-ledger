import { CANDIDATE_IDS, emptyShares, type CandidateId, type Shares } from "@/data/candidates";

export function normalize(s: Shares, ids: CandidateId[] = CANDIDATE_IDS): Shares {
  const total = ids.reduce((a, id) => a + Math.max(0, s[id]), 0) || 1;
  const out = emptyShares();
  for (const id of CANDIDATE_IDS) out[id] = ids.includes(id) ? (Math.max(0, s[id]) / total) * 100 : 0;
  return out;
}

export function normalizeRecord<K extends string>(rec: Record<K, number>, keys: K[]): Record<K, number> {
  const total = keys.reduce((a, k) => a + Math.max(0, rec[k] ?? 0), 0) || 1;
  const out = {} as Record<K, number>;
  for (const k of keys) out[k] = (Math.max(0, rec[k] ?? 0) / total) * 100;
  return out;
}

export function ranked(s: Shares, ids: CandidateId[] = CANDIDATE_IDS): CandidateId[] {
  return [...ids].sort((a, b) => s[b] - s[a]);
}

export function rankedKeys<K extends string>(rec: Record<K, number>, keys: K[]): K[] {
  return [...keys].sort((a, b) => (rec[b] ?? 0) - (rec[a] ?? 0));
}

export const leaderOf = (s: Shares, ids: CandidateId[] = CANDIDATE_IDS): CandidateId => ranked(s, ids)[0];

export function meanAbsError(pred: Shares, actual: Shares, ids: CandidateId[] = CANDIDATE_IDS): number {
  if (!ids.length) return 0;
  return ids.reduce((a, id) => a + Math.abs(pred[id] - actual[id]), 0) / ids.length;
}

export function meanAbsErrorRecord<K extends string>(
  pred: Record<K, number>,
  actual: Record<K, number>,
  keys: K[],
): number {
  if (!keys.length) return 0;
  return keys.reduce((a, k) => a + Math.abs((pred[k] ?? 0) - (actual[k] ?? 0)), 0) / keys.length;
}

export type Grade = "A+" | "A" | "B" | "C" | "D" | "F";

/** 0–100 accuracy score derived from mean absolute error (lower MAE = higher score). */
export function accuracyScoreFromMae(mae: number): number {
  return Math.max(0, Math.min(100, Math.round((100 - mae * 4.2) * 10) / 10));
}

export function gradeFor(mae: number): Grade {
  if (mae < 1.5) return "A+";
  if (mae < 3.5) return "A";
  if (mae < 6.5) return "B";
  if (mae < 10) return "C";
  if (mae < 15) return "D";
  return "F";
}

export const GRADE_STYLE: Record<Grade, { bg: string; fg: string; label: string }> = {
  "A+": { bg: "#006b40", fg: "#fff", label: "Bullseye" },
  A: { bg: "#17944a", fg: "#fff", label: "Sharp" },
  B: { bg: "#6aa84f", fg: "#fff", label: "Solid" },
  C: { bg: "#e0b100", fg: "#1a1a1a", label: "Shaky" },
  D: { bg: "#e07a00", fg: "#fff", label: "Wide miss" },
  F: { bg: "#cf2e2e", fg: "#fff", label: "Big miss" },
};

/** Deterministic pseudo-noise in [-0.5, 0.5) used to build placeholder sub-national figures. */
export function hashNoise(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000 - 0.5;
}
