import { CANDIDATE_IDS, emptyShares, type CandidateId, type Shares } from "@/data/candidates";
import { RESULTS_2023 } from "@/data/inec";
import { POLLS_2023, type Poll2023 } from "@/data/polls2023";
import { STATES_2023, ZONE_RESULTS_2023, aggregate } from "@/data/states2023";
import type { Zone } from "@/data/zones";
import { gradeFor, leaderOf, meanAbsError, normalize, type Grade } from "./stats";

export type Scope = { zone: Zone | "all"; state: string | "all" };

export interface PollsterScore {
  poll: Poll2023;
  predicted: Shares;
  actual: Shares;
  errors: Shares; // predicted − actual, pts
  mae: number;
  grade: Grade;
  predictedWinner: CandidateId;
  actualWinner: CandidateId;
  calledWinner: boolean;
}

export function actualFor(scope: Scope): Shares {
  if (scope.state !== "all") {
    const s = STATES_2023.find((x) => x.state === scope.state);
    if (s) return normalize(s.shares);
  }
  if (scope.zone !== "all") return normalize(ZONE_RESULTS_2023[scope.zone].shares);
  return normalize(RESULTS_2023);
}

export function predictionFor(poll: Poll2023, scope: Scope): Shares {
  if (scope.state !== "all") {
    const s = STATES_2023.find((x) => x.state === scope.state);
    if (s) return poll.zones[s.zone];
  }
  if (scope.zone !== "all") return poll.zones[scope.zone];
  return poll.national;
}

export function scorePolls(scope: Scope = { zone: "all", state: "all" }, ids: CandidateId[] = CANDIDATE_IDS): PollsterScore[] {
  const actual = actualFor(scope);
  const actualWinner = leaderOf(actual);
  return POLLS_2023.map((poll) => {
    const predicted = predictionFor(poll, scope);
    const errors = emptyShares();
    for (const id of CANDIDATE_IDS) errors[id] = predicted[id] - actual[id];
    const mae = meanAbsError(predicted, actual, ids);
    const predictedWinner = leaderOf(predicted);
    return {
      poll,
      predicted,
      actual,
      errors,
      mae,
      grade: gradeFor(mae),
      predictedWinner,
      actualWinner,
      calledWinner: predictedWinner === actualWinner,
    };
  }).sort((a, b) => a.mae - b.mae);
}

export function scopeAggregate(scope: Scope) {
  if (scope.state !== "all") return aggregate(STATES_2023.filter((s) => s.state === scope.state));
  if (scope.zone !== "all") return aggregate(STATES_2023.filter((s) => s.zone === scope.zone));
  return aggregate(STATES_2023);
}

/** Simple unweighted average of all pollsters' national predictions. */
export function consensus2023(): Shares {
  const out = emptyShares();
  for (const p of POLLS_2023) for (const id of CANDIDATE_IDS) out[id] += p.national[id] / POLLS_2023.length;
  return out;
}
