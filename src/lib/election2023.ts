import rawActuals from "@data/election2023Actuals.json";
import rawPolls2023 from "@data/polls2023.json";
import { ZONES, type Zone } from "@/data/zones";
import {
  MAJOR_PARTY_KEYS_2023,
  PARTY_KEYS_2023,
  type Election2023Actuals,
  type JurisdictionResult2023,
  type PartyKey2023,
  type Poll2023Record,
  type StateResult2023Record,
} from "@/types/election";
import {
  accuracyScoreFromMae,
  gradeFor,
  meanAbsErrorRecord,
  normalizeRecord,
  rankedKeys,
  type Grade,
} from "./stats";

export const ACTUALS_2023 = rawActuals as unknown as Election2023Actuals;
export const POLLS_2023_DATA = rawPolls2023 as unknown as Poll2023Record[];

export function calcUncastMargin(j: { totalRegisteredVoters: number; totalVotesCast: number }): number {
  return j.totalRegisteredVoters - j.totalVotesCast;
}

export function calcTurnoutPct(j: { totalRegisteredVoters: number; totalVotesCast: number }): number {
  return j.totalRegisteredVoters > 0 ? (j.totalVotesCast / j.totalRegisteredVoters) * 100 : 0;
}

export function sharesFromJurisdiction(j: JurisdictionResult2023): Record<PartyKey2023, number> {
  return {
    APC: j.results.APC.percentage,
    PDP: j.results.PDP.percentage,
    LP: j.results.LP.percentage,
    NNPP: j.results.NNPP.percentage,
    OTHERS: j.results.OTHERS.percentage,
  };
}

/** Combined 2023 INEC national vote share (%) for any list of 2023 party keys (e.g. ["LP", "NNPP"]). */
export function baseline2023NationalShare(keys?: PartyKey2023[]): number | null {
  if (!keys || keys.length === 0) return null;
  return keys.reduce((sum, k) => sum + (ACTUALS_2023.national.results[k]?.percentage ?? 0), 0);
}

/** Combined 2023 INEC zone share (%) for a given zone and list of 2023 party keys. */
export function baseline2023ZoneShare(zone: Zone, keys?: PartyKey2023[]): number {
  if (!keys || keys.length === 0) return 0;
  const z = ACTUALS_2023.zones[zone];
  return keys.reduce((sum, k) => sum + (z.results[k]?.percentage ?? 0), 0);
}

export type Scope2023 = { zone: Zone | "all"; state: string | "all" };

export interface ScoredPoll2023 {
  poll: Poll2023Record;
  /** True when the user selected a zone/state that this pollster did not publish breakdowns for. */
  nationalOnlyForScope: boolean;
  /** Normalized predicted shares for the active scope (null if nationalOnlyForScope is true). */
  predicted: Record<PartyKey2023, number> | null;
  /** Always-available normalized national predictions. */
  nationalPredicted: Record<PartyKey2023, number>;
  actual: Record<PartyKey2023, number>;
  /** Exact difference: Predicted % minus Actual INEC % (null if nationalOnlyForScope is true). */
  errors: Record<PartyKey2023, number> | null;
  /** MAE for the active scope (falls back to national MAE for sorting/grading when national-only). */
  mae: number;
  accuracyScore: number;
  grade: Grade;
  predictedWinner: PartyKey2023;
  actualWinner: PartyKey2023;
  calledWinner: boolean;
}

const NAT_ACTUAL_NORM = normalizeRecord(sharesFromJurisdiction(ACTUALS_2023.national), MAJOR_PARTY_KEYS_2023);

export function actualSharesForScope(scope: Scope2023): Record<PartyKey2023, number> {
  if (scope.state !== "all") {
    const s = ACTUALS_2023.states.find((x) => x.state === scope.state);
    if (s) {
      return {
        ...normalizeRecord(sharesFromJurisdiction(s), MAJOR_PARTY_KEYS_2023),
        OTHERS: s.results.OTHERS.percentage,
      };
    }
  }
  if (scope.zone !== "all") {
    const z = ACTUALS_2023.zones[scope.zone];
    return {
      ...normalizeRecord(sharesFromJurisdiction(z), MAJOR_PARTY_KEYS_2023),
      OTHERS: z.results.OTHERS.percentage,
    };
  }
  return { ...NAT_ACTUAL_NORM, OTHERS: ACTUALS_2023.national.results.OTHERS.percentage };
}

/**
 * Returns verified predictions for the given scope.
 * Never fabricates sub-national numbers: returns `null` if the pollster only published national totals.
 */
export function predictionForScope(poll: Poll2023Record, scope: Scope2023): Record<PartyKey2023, number> | null {
  if (scope.state !== "all") {
    const explicit = poll.regionalOrStatePredictions?.[scope.state];
    if (!explicit) return null;
    return { ...normalizeRecord(explicit, MAJOR_PARTY_KEYS_2023), OTHERS: explicit.OTHERS ?? 0 };
  }
  if (scope.zone !== "all") {
    const explicit = poll.regionalOrStatePredictions?.[scope.zone];
    if (!explicit) return null;
    return { ...normalizeRecord(explicit, MAJOR_PARTY_KEYS_2023), OTHERS: explicit.OTHERS ?? 0 };
  }
  return {
    ...normalizeRecord(poll.nationalPredictions, MAJOR_PARTY_KEYS_2023),
    OTHERS: poll.nationalPredictions.OTHERS ?? 0,
  };
}

export function scorePolls2023(
  scope: Scope2023 = { zone: "all", state: "all" },
  keys: Exclude<PartyKey2023, "OTHERS">[] = MAJOR_PARTY_KEYS_2023,
): ScoredPoll2023[] {
  const actual = actualSharesForScope(scope);
  const actualWinner = rankedKeys(actual, MAJOR_PARTY_KEYS_2023)[0];
  const nationalActual = { ...NAT_ACTUAL_NORM, OTHERS: ACTUALS_2023.national.results.OTHERS.percentage };
  const nationalWinner = rankedKeys(nationalActual, MAJOR_PARTY_KEYS_2023)[0];

  return POLLS_2023_DATA.map((poll) => {
    const nationalPredicted: Record<PartyKey2023, number> = {
      ...normalizeRecord(poll.nationalPredictions, MAJOR_PARTY_KEYS_2023),
      OTHERS: poll.nationalPredictions.OTHERS ?? 0,
    };
    const predicted = predictionForScope(poll, scope);
    const nationalOnlyForScope = predicted === null;

    let errors: Record<PartyKey2023, number> | null = null;
    if (predicted) {
      errors = {} as Record<PartyKey2023, number>;
      for (const k of PARTY_KEYS_2023) {
        errors[k] = (predicted[k] ?? 0) - (actual[k] ?? 0);
      }
    }

    const mae = predicted
      ? meanAbsErrorRecord(predicted, actual, keys)
      : meanAbsErrorRecord(nationalPredicted, nationalActual, keys);
    const predictedWinner = predicted
      ? rankedKeys(predicted, MAJOR_PARTY_KEYS_2023)[0]
      : rankedKeys(nationalPredicted, MAJOR_PARTY_KEYS_2023)[0];
    const calledWinner = predicted ? predictedWinner === actualWinner : predictedWinner === nationalWinner;

    return {
      poll,
      nationalOnlyForScope,
      predicted,
      nationalPredicted,
      actual,
      errors,
      mae,
      accuracyScore: accuracyScoreFromMae(mae),
      grade: gradeFor(mae),
      predictedWinner,
      actualWinner,
      calledWinner,
    };
  }).sort((a, b) => a.mae - b.mae);
}

export function scopeTurnoutSummary(scope: Scope2023) {
  if (scope.state !== "all") {
    const s = ACTUALS_2023.states.find((x) => x.state === scope.state);
    if (s) {
      return {
        registered: s.totalRegisteredVoters,
        cast: s.totalVotesCast,
        uncastMargin: calcUncastMargin(s),
        turnoutPct: calcTurnoutPct(s),
      };
    }
  }
  if (scope.zone !== "all") {
    const z = ACTUALS_2023.zones[scope.zone];
    return {
      registered: z.totalRegisteredVoters,
      cast: z.totalVotesCast,
      uncastMargin: calcUncastMargin(z),
      turnoutPct: calcTurnoutPct(z),
    };
  }
  const n = ACTUALS_2023.national;
  return {
    registered: n.totalRegisteredVoters,
    cast: n.totalVotesCast,
    uncastMargin: calcUncastMargin(n),
    turnoutPct: calcTurnoutPct(n),
  };
}

export function statesForZone(zone: Zone | "all"): StateResult2023Record[] {
  if (zone === "all") return ACTUALS_2023.states;
  return ACTUALS_2023.states.filter((s) => s.zone === zone);
}

export function consensus2023National(): Record<PartyKey2023, number> {
  const out: Record<PartyKey2023, number> = { APC: 0, PDP: 0, LP: 0, NNPP: 0, OTHERS: 0 };
  for (const p of POLLS_2023_DATA) {
    const norm = normalizeRecord(p.nationalPredictions, MAJOR_PARTY_KEYS_2023);
    for (const k of MAJOR_PARTY_KEYS_2023) out[k] += norm[k] / POLLS_2023_DATA.length;
  }
  return out;
}

/** Normalize a 2023 poll's national predictions across all 5 party keys (APC, PDP, LP, NNPP, OTHERS). */
export function normalizedAll5National(poll: Poll2023Record): Record<PartyKey2023, number> {
  return normalizeRecord(poll.nationalPredictions, PARTY_KEYS_2023);
}

/** INEC 2023 national valid-vote shares across all 5 party keys (sums to 100%). */
export function actualAll5National(): Record<PartyKey2023, number> {
  return sharesFromJurisdiction(ACTUALS_2023.national);
}

export type MethodologyGroup =
  | "Mixed Mode (F2F + Phone)"
  | "In-Person (Face-to-Face)"
  | "Phone (CATI)"
  | "Online / Smartphone App";

export function classifyMethodology(method: string): MethodologyGroup {
  const m = method.toLowerCase();
  if (m.includes("mixed")) return "Mixed Mode (F2F + Phone)";
  if (m.includes("face-to-face") || m.includes("in-person")) return "In-Person (Face-to-Face)";
  if (m.includes("app") || m.includes("online")) return "Online / Smartphone App";
  return "Phone (CATI)";
}

export interface MethodologyStat {
  group: MethodologyGroup;
  avgMae: number;
  avgScore: number;
  polls: ScoredPoll2023[];
  color: string;
}

const METHOD_COLORS: Record<MethodologyGroup, string> = {
  "Mixed Mode (F2F + Phone)": "#008751",
  "In-Person (Face-to-Face)": "#1f5fbf",
  "Phone (CATI)": "#de8600",
  "Online / Smartphone App": "#cf2e2e",
};

export function methodologyBreakdown2023(): MethodologyStat[] {
  const scored = scorePolls2023();
  const buckets = new Map<MethodologyGroup, ScoredPoll2023[]>();

  for (const s of scored) {
    const g = classifyMethodology(s.poll.methodology);
    const list = buckets.get(g) ?? [];
    list.push(s);
    buckets.set(g, list);
  }

  return Array.from(buckets.entries())
    .map(([group, polls]) => {
      const avgMae = polls.reduce((a, p) => a + p.mae, 0) / polls.length;
      const avgScore = polls.reduce((a, p) => a + p.accuracyScore, 0) / polls.length;
      return { group, avgMae, avgScore, polls, color: METHOD_COLORS[group] };
    })
    .sort((a, b) => a.avgMae - b.avgMae);
}

export { ZONES };
