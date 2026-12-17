import { ZONES, type Zone } from "@/data/zones";
import { ACTUALS_2023, calcTurnoutPct } from "@/lib/election2023";
import type { Ticket2027 } from "@/types/election";

export interface ZoneSetting2027 {
  turnout: number; // %
  swing: Record<string, number>; // pts added to each 2027 ticket's baseline share
}

export type SimSettings2027 = Record<Zone, ZoneSetting2027>;

export const BASE_ZONE_TURNOUT_2023 = Object.fromEntries(
  ZONES.map((z) => [z, Number(calcTurnoutPct(ACTUALS_2023.zones[z]).toFixed(1))]),
) as Record<Zone, number>;

export const STATES_REQUIRED = 24; // two-thirds of 36 states

export function baselineSettings2027(tickets: Ticket2027[]): SimSettings2027 {
  const zeroSwing = Object.fromEntries(tickets.map((t) => [t.id, 0]));
  return Object.fromEntries(
    ZONES.map((z) => [z, { turnout: BASE_ZONE_TURNOUT_2023[z], swing: { ...zeroSwing } }]),
  ) as SimSettings2027;
}

export interface SimResult2027 {
  totalRegistered: number;
  totalCast: number;
  nationalTurnoutPct: number;
  votes: Record<string, number>;
  shares: Record<string, number>;
  statesWon: Record<string, number>;
  states25: Record<string, number>;
  zoneShares: Record<Zone, Record<string, number>>;
  winnerId: string;
  outright: boolean;
}

export function simulate2027(
  settings: SimSettings2027,
  tickets: Ticket2027[],
  registered2027Total?: number | null,
): SimResult2027 {
  const ids = tickets.map((t) => t.id);
  const votes: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  const statesWon: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  const states25: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  const zoneVotes = Object.fromEntries(
    ZONES.map((z) => [z, Object.fromEntries(ids.map((id) => [id, 0]))]),
  ) as Record<Zone, Record<string, number>>;

  const regScale =
    registered2027Total && registered2027Total > 0
      ? registered2027Total / ACTUALS_2023.national.totalRegisteredVoters
      : 1;

  let totalRegistered = 0;
  let totalCast = 0;

  for (const s of ACTUALS_2023.states) {
    const zs = settings[s.zone];
    const baseZoneT = BASE_ZONE_TURNOUT_2023[s.zone] || 26.7;
    const factor = zs.turnout / baseZoneT;
    const stateT = Math.min(92, calcTurnoutPct(s) * factor);
    const stateReg = s.totalRegisteredVoters * regScale;
    const cast = (stateReg * stateT) / 100;

    totalRegistered += stateReg;
    totalCast += cast;

    // Map 2023 state percentages to 2027 tickets via baseline2023CombinedKeys
    const adj: Record<string, number> = {};
    for (const t of tickets) {
      const keys = t.baseline2023CombinedKeys ?? [];
      let basePct = 0;
      if (keys.length > 0) {
        basePct = keys.reduce((sum, k) => sum + (s.results[k]?.percentage ?? 0), 0);
      } else if (t.id === "PDP") {
        // Remaining PDP residual share in states where ADC draws from 2023 PDP
        basePct = Math.min(8, (s.results.PDP?.percentage ?? 0) * 0.18);
      }
      adj[t.id] = Math.max(0, basePct + (zs.swing[t.id] ?? 0));
    }

    const adjSum = ids.reduce((a, id) => a + adj[id], 0) || 1;
    const stateShares: Record<string, number> = {};
    for (const id of ids) {
      stateShares[id] = (adj[id] / adjSum) * 100;
      const v = (cast * stateShares[id]) / 100;
      votes[id] += v;
      zoneVotes[s.zone][id] += v;
    }

    const stateWinner = [...ids].sort((a, b) => stateShares[b] - stateShares[a])[0];
    if (stateWinner) statesWon[stateWinner] += 1;

    if (s.state !== "FCT") {
      for (const id of ids) {
        if (stateShares[id] >= 25) states25[id] += 1;
      }
    }
  }

  const shares: Record<string, number> = {};
  for (const id of ids) shares[id] = totalCast > 0 ? (votes[id] / totalCast) * 100 : 0;

  const zoneShares = {} as Record<Zone, Record<string, number>>;
  for (const z of ZONES) {
    const zTot = ids.reduce((a, id) => a + zoneVotes[z][id], 0) || 1;
    zoneShares[z] = {};
    for (const id of ids) zoneShares[z][id] = (zoneVotes[z][id] / zTot) * 100;
  }

  const winnerId = [...ids].sort((a, b) => votes[b] - votes[a])[0] ?? ids[0] ?? "";
  const nationalTurnoutPct = totalRegistered > 0 ? (totalCast / totalRegistered) * 100 : 0;

  return {
    totalRegistered,
    totalCast,
    nationalTurnoutPct,
    votes,
    shares,
    statesWon,
    states25,
    zoneShares,
    winnerId,
    outright: (states25[winnerId] ?? 0) >= STATES_REQUIRED,
  };
}

export interface SimPreset2027 {
  id: string;
  label: string;
  emoji: string;
  desc: string;
  apply: (base: SimSettings2027) => SimSettings2027;
}

const clampT = (n: number) => Math.max(10, Math.min(75, Number(n.toFixed(1))));
const mapZones = (s: SimSettings2027, fn: (z: Zone, zs: ZoneSetting2027) => ZoneSetting2027): SimSettings2027 =>
  Object.fromEntries(ZONES.map((z) => [z, fn(z, s[z])])) as SimSettings2027;

export const PRESETS_2027: SimPreset2027[] = [
  {
    id: "baseline",
    label: "2023 Coalition Baseline",
    emoji: "⏪",
    desc: "2023 turnout (~26.7%) with LP + NNPP combined into NDC",
    apply: (s) => s,
  },
  {
    id: "high-turnout",
    label: "45% Turnout Surge",
    emoji: "📈",
    desc: "Boosts voter turnout +18 pts nationwide above 2023's 26.7%",
    apply: (s) => mapZones(s, (_z, zs) => ({ ...zs, turnout: clampT(zs.turnout + 18) })),
  },
  {
    id: "ndc-surge",
    label: "NDC Youth and Kano Wave",
    emoji: "🟢",
    desc: "Southern, North Central and North West turnout +12, NDC +6",
    apply: (s) =>
      mapZones(s, (z, zs) =>
        ["South West", "South South", "North Central", "South East", "North West"].includes(z)
          ? {
              turnout: clampT(zs.turnout + 12),
              swing: { ...zs.swing, NDC: (zs.swing.NDC ?? 0) + (z === "South East" ? 2 : 6) },
            }
          : zs,
      ),
  },
  {
    id: "apc-sweep",
    label: "APC Incumbency Sweep",
    emoji: "🔵",
    desc: "NW, NE and SW turnout +8, APC +7",
    apply: (s) =>
      mapZones(s, (z, zs) =>
        ["North West", "North East", "South West"].includes(z)
          ? {
              turnout: clampT(zs.turnout + 8),
              swing: { ...zs.swing, APC: (zs.swing.APC ?? 0) + 7 },
            }
          : zs,
      ),
  },
  {
    id: "adc-rally",
    label: "ADC Opposition Rally",
    emoji: "🟣",
    desc: "NE, NW and SS turnout +10, ADC +8, APC −4",
    apply: (s) =>
      mapZones(s, (z, zs) => ({
        turnout: ["North East", "North West", "South South"].includes(z) ? clampT(zs.turnout + 10) : zs.turnout,
        swing: {
          ...zs.swing,
          ADC: (zs.swing.ADC ?? 0) + 8,
          APC: (zs.swing.APC ?? 0) - 4,
        },
      })),
  },
];
