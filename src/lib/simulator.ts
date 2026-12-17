import { CANDIDATE_IDS, emptyShares, type CandidateId, type Shares } from "@/data/candidates";
import { STATES_2023, ZONE_RESULTS_2023, stateTurnout } from "@/data/states2023";
import { ZONES, type Zone } from "@/data/zones";
import { leaderOf } from "./stats";

export interface ZoneSetting {
  turnout: number; // %
  swing: Shares; // pts added to each candidate's 2023 share
}
export type SimSettings = Record<Zone, ZoneSetting>;

export const BASE_ZONE_TURNOUT = Object.fromEntries(
  ZONES.map((z) => [z, stateTurnout(ZONE_RESULTS_2023[z])]),
) as Record<Zone, number>;

export function baselineSettings(): SimSettings {
  return Object.fromEntries(
    ZONES.map((z) => [z, { turnout: Number(BASE_ZONE_TURNOUT[z].toFixed(1)), swing: emptyShares() }]),
  ) as SimSettings;
}

export interface SimResult {
  totalCast: number;
  votes: Shares;
  shares: Shares;
  statesWon: Shares;
  states25: Shares; // count of the 36 states (excl. FCT) with ≥25%
  zoneShares: Record<Zone, Shares>;
  winner: CandidateId;
  outright: boolean;
}

export const STATES_REQUIRED = 24; // two-thirds of 36 states

export function simulate(settings: SimSettings): SimResult {
  const votes = emptyShares();
  const statesWon = emptyShares();
  const states25 = emptyShares();
  const zoneVotes = Object.fromEntries(ZONES.map((z) => [z, emptyShares()])) as Record<Zone, Shares>;
  let totalCast = 0;

  for (const s of STATES_2023) {
    const zs = settings[s.zone];
    const factor = zs.turnout / BASE_ZONE_TURNOUT[s.zone];
    const t = Math.min(95, stateTurnout(s) * factor);
    const cast = (s.registered * t) / 100;
    totalCast += cast;

    const baseSum = CANDIDATE_IDS.reduce((a, id) => a + s.shares[id], 0);
    const others = Math.max(0, 100 - baseSum);
    const adj = emptyShares();
    for (const id of CANDIDATE_IDS) adj[id] = Math.max(0, s.shares[id] + zs.swing[id]);
    const adjSum = CANDIDATE_IDS.reduce((a, id) => a + adj[id], 0) || 1;
    const scale = (100 - others) / adjSum;

    const stateShares = emptyShares();
    for (const id of CANDIDATE_IDS) {
      stateShares[id] = adj[id] * scale;
      const v = (cast * stateShares[id]) / 100;
      votes[id] += v;
      zoneVotes[s.zone][id] += v;
    }
    statesWon[leaderOf(stateShares)] += 1;
    if (s.state !== "FCT") for (const id of CANDIDATE_IDS) if (stateShares[id] >= 25) states25[id] += 1;
  }

  const shares = emptyShares();
  for (const id of CANDIDATE_IDS) shares[id] = (votes[id] / totalCast) * 100;

  const zoneShares = {} as Record<Zone, Shares>;
  for (const z of ZONES) {
    const tot = CANDIDATE_IDS.reduce((a, id) => a + zoneVotes[z][id], 0) || 1;
    zoneShares[z] = emptyShares();
    for (const id of CANDIDATE_IDS) zoneShares[z][id] = (zoneVotes[z][id] / tot) * 100;
  }

  const winner = leaderOf(votes);
  return { totalCast, votes, shares, statesWon, states25, zoneShares, winner, outright: states25[winner] >= STATES_REQUIRED };
}

type Preset = { id: string; label: string; emoji: string; desc: string; apply: (s: SimSettings) => SimSettings };

const mapZones = (s: SimSettings, fn: (z: Zone, zs: ZoneSetting) => ZoneSetting): SimSettings =>
  Object.fromEntries(ZONES.map((z) => [z, fn(z, s[z])])) as SimSettings;

const clampT = (n: number) => Math.max(5, Math.min(90, Number(n.toFixed(1))));

export const PRESETS: Preset[] = [
  { id: "replay", label: "2023 Replay", emoji: "⏪", desc: "Baseline: 2023 results & turnout", apply: () => baselineSettings() },
  {
    id: "youth",
    label: "Youth Surge",
    emoji: "📱",
    desc: "Southern & Middle Belt turnout +12, Obi gains",
    apply: (s) =>
      mapZones(s, (z, zs) =>
        ["South West", "South South", "North Central", "South East"].includes(z)
          ? { turnout: clampT(zs.turnout + 12), swing: { ...zs.swing, obi: z === "South East" ? 3 : 7 } }
          : zs,
      ),
  },
  {
    id: "north",
    label: "Northern Consolidation",
    emoji: "🧭",
    desc: "NW/NE turnout +8, Tinubu +6",
    apply: (s) =>
      mapZones(s, (z, zs) =>
        z === "North West" || z === "North East"
          ? { turnout: clampT(zs.turnout + 8), swing: { ...zs.swing, tinubu: 6, kwankwaso: z === "North West" ? -3 : 0 } }
          : zs,
      ),
  },
  {
    id: "coalition",
    label: "Opposition Unites",
    emoji: "🤝",
    desc: "Atiku +5 everywhere, Tinubu −3",
    apply: (s) => mapZones(s, (_z, zs) => ({ ...zs, swing: { ...zs.swing, atiku: 5, tinubu: -3 } })),
  },
  {
    id: "apathy",
    label: "Low-Turnout Grind",
    emoji: "😴",
    desc: "Turnout −6 pts in every zone",
    apply: (s) => mapZones(s, (_z, zs) => ({ ...zs, turnout: clampT(zs.turnout - 6) })),
  },
];
