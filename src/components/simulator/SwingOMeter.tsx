"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useElection2027 } from "@/components/Election2027Provider";
import { RegionalStackChart } from "@/components/charts/RegionalStackChart";
import { AnimatedBar } from "@/components/ui/AnimatedBar";
import { ZONES, ZONE_SHORT, type Zone } from "@/data/zones";
import { rankedTickets } from "@/lib/election2027";
import { fmtCompact, fmtPct, fmtPts } from "@/lib/format";
import {
  BASE_ZONE_TURNOUT_2023,
  PRESETS_2027,
  STATES_REQUIRED,
  baselineSettings2027,
  simulate2027,
  type SimSettings2027,
} from "@/lib/simulator2027";

function sliderStyle(value: number, min: number, max: number, color: string): CSSProperties {
  const pct = ((value - min) / (max - min)) * 100;
  return { "--pct": `${Math.max(0, Math.min(100, pct))}%`, "--fill": color } as CSSProperties;
}

export function SwingOMeter() {
  const { data } = useElection2027();
  const tickets = data.tickets;
  const [settings, setSettings] = useState<SimSettings2027>(() => baselineSettings2027(tickets));
  const [activePreset, setActivePreset] = useState<string>("baseline");
  const [activeZone, setActiveZone] = useState<Zone>("South West");

  // Keep ticket keys synced if tickets change via /admin
  useEffect(() => {
    setSettings((prev) => {
      const next = { ...prev };
      for (const z of ZONES) {
        const sw = { ...prev[z].swing };
        for (const t of tickets) if (sw[t.id] === undefined) sw[t.id] = 0;
        next[z] = { ...prev[z], swing: sw };
      }
      return next;
    });
  }, [tickets]);

  const result = useMemo(
    () => simulate2027(settings, tickets, data.voterStats.totalRegisteredVoters),
    [settings, tickets, data.voterStats.totalRegisteredVoters],
  );

  const ordered = useMemo(() => rankedTickets(tickets, result.votes), [tickets, result.votes]);
  const winner = ordered[0];
  const runnerUp = ordered[1];
  const marginPts = winner && runnerUp ? (result.shares[winner.id] ?? 0) - (result.shares[runnerUp.id] ?? 0) : 0;
  const marginVotes = winner && runnerUp ? (result.votes[winner.id] ?? 0) - (result.votes[runnerUp.id] ?? 0) : 0;

  const applyPreset = (id: string) => {
    const preset = PRESETS_2027.find((p) => p.id === id);
    if (!preset) return;
    setSettings(preset.apply(baselineSettings2027(tickets)));
    setActivePreset(id);
  };

  const setZoneTurnout = (z: Zone, turnout: number) => {
    setActivePreset("");
    setSettings((prev) => ({
      ...prev,
      [z]: { ...prev[z], turnout },
    }));
  };

  const setZoneSwing = (z: Zone, ticketId: string, val: number) => {
    setActivePreset("");
    setSettings((prev) => ({
      ...prev,
      [z]: { ...prev[z], swing: { ...prev[z].swing, [ticketId]: val } },
    }));
  };

  const resetZone = (z: Zone) => {
    const base = baselineSettings2027(tickets)[z];
    setActivePreset("");
    setSettings((prev) => ({ ...prev, [z]: base }));
  };

  const curZone = settings[activeZone];
  const curZoneShares = result.zoneShares[activeZone];
  const curZoneLeader = rankedTickets(tickets, curZoneShares)[0];

  if (!winner) return null;

  return (
    <div className="space-y-6">
      {/* Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="kicker mr-1">Scenarios:</span>
        {PRESETS_2027.map((p) => {
          const active = activePreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              title={p.desc}
              className={`chip cursor-pointer ${
                active
                  ? "border-ink bg-ink text-white"
                  : "border-rule bg-white text-ink hover:border-ink/50 hover:bg-paper"
              }`}
            >
              <span aria-hidden>{p.emoji}</span>
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Live outcome banner */}
      <div className="card overflow-hidden">
        <div
          className="flex flex-col gap-4 px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between"
          style={{ background: winner.color }}
        >
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-white/80 uppercase">
              Projected 2027 Coalition Outcome
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h3 className="font-serif text-2xl font-bold sm:text-3xl">{winner.shortLabel}</h3>
              <span className="rounded bg-white/20 px-2 py-0.5 text-xs font-bold tracking-wider">
                {winner.partyCode}
              </span>
            </div>
            {runnerUp && (
              <p className="mt-1 text-xs text-white/90">
                Leads {runnerUp.shortLabel} by <strong className="num">+{marginPts.toFixed(1)} pts</strong> (
                {fmtCompact(marginVotes)} votes) ·{" "}
                <strong className="num">{fmtCompact(result.totalCast)}</strong> cast (
                <strong className="num">{fmtPct(result.nationalTurnoutPct)}</strong> national turnout)
              </p>
            )}
          </div>
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                result.outright ? "bg-white text-ink" : "bg-amber-300 text-ink"
              }`}
            >
              {result.outright ? "✓ Wins outright (Round 1)" : "⚠ Runoff triggered"}
            </span>
            <p className="num text-[11px] text-white/85">
              ≥25% in <strong>{result.states25[winner.id] ?? 0}</strong> / 36 states (needs {STATES_REQUIRED})
            </p>
          </div>
        </div>

        {/* National ticket bars */}
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          {ordered.map((t) => {
            const share = result.shares[t.id] ?? 0;
            const s25 = result.states25[t.id] ?? 0;
            return (
              <div key={t.id} className="min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5 font-bold">
                    <span
                      className="shrink-0 rounded-[3px] px-1.5 py-px text-[10px] font-bold text-white"
                      style={{ background: t.color }}
                    >
                      {t.partyCode}
                    </span>
                    <span className="truncate">{t.shortLabel}</span>
                  </span>
                  <span className="num shrink-0 font-serif text-lg font-bold" style={{ color: t.color }}>
                    {fmtPct(share)}
                  </span>
                </div>
                <AnimatedBar
                  value={share}
                  max={65}
                  color={t.color}
                  height={7}
                  duration={350}
                  label={`${t.shortLabel} projected share`}
                />
                <div className="num flex items-center justify-between text-[11px] text-muted">
                  <span>{fmtCompact(result.votes[t.id] ?? 0)}</span>
                  <span>
                    {result.statesWon[t.id] ?? 0} won · {s25}/36 ≥25%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls + Regional chart */}
      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Interactive zone sliders */}
        <div className="card min-w-0 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="kicker">Regional controls</p>
              <h3 className="font-serif text-xl font-bold">Adjust turnout and coalition vote-share swing</h3>
            </div>
            <button
              type="button"
              onClick={() => resetZone(activeZone)}
              className="text-xs font-bold text-naija hover:underline"
            >
              Reset {ZONE_SHORT[activeZone]}
            </button>
          </div>

          {/* Zone tabs */}
          <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Geopolitical zones">
            {ZONES.map((z) => {
              const selected = activeZone === z;
              const zLeader = rankedTickets(tickets, result.zoneShares[z])[0];
              return (
                <button
                  key={z}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveZone(z)}
                  className={`chip cursor-pointer ${
                    selected
                      ? "border-ink bg-ink text-white"
                      : "border-rule bg-white text-muted hover:border-ink/40 hover:text-ink"
                  }`}
                >
                  {zLeader && (
                    <span className="h-2 w-2 rounded-full" style={{ background: zLeader.color }} aria-hidden />
                  )}
                  <span>{ZONE_SHORT[z]}</span>
                  <span className="hidden font-normal sm:inline">· {z}</span>
                </button>
              );
            })}
          </div>

          {/* Selected zone readout */}
          {curZoneLeader && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md bg-paper px-3.5 py-2.5 text-xs">
              <span className="font-bold text-ink">{activeZone}</span>
              <span className="flex items-center gap-2 text-muted">
                Projected leader:
                <span
                  className="rounded-[3px] px-1.5 py-px text-[10px] font-bold text-white"
                  style={{ background: curZoneLeader.color }}
                >
                  {curZoneLeader.partyCode}
                </span>
                <strong className="num text-ink">{fmtPct(curZoneShares[curZoneLeader.id] ?? 0)}</strong>
              </span>
            </div>
          )}

          {/* Turnout slider */}
          <div className="mt-5 space-y-2 border-b border-dashed border-rule pb-5">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sim-turnout" className="font-bold">
                {activeZone} turnout
              </label>
              <span className="num font-semibold">
                {fmtPct(curZone.turnout)}{" "}
                <span className="text-xs font-normal text-muted">
                  (2023: {fmtPct(BASE_ZONE_TURNOUT_2023[activeZone])})
                </span>
              </span>
            </div>
            <input
              id="sim-turnout"
              type="range"
              min={10}
              max={75}
              step={0.5}
              value={curZone.turnout}
              onChange={(e) => setZoneTurnout(activeZone, Number(e.target.value))}
              className="slider"
              style={sliderStyle(curZone.turnout, 10, 75, "#008751")}
            />
            <div className="flex justify-between text-[10px] text-muted">
              <span>10% (low)</span>
              <span>26.7% (2023 avg)</span>
              <span>75% (surge)</span>
            </div>
          </div>

          {/* Ticket swing sliders */}
          <div className="mt-5 space-y-4">
            <p className="kicker">2027 ticket vote-share swing vs. baseline (percentage points)</p>
            {tickets.map((t) => {
              const val = curZone.swing[t.id] ?? 0;
              return (
                <div key={t.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <label htmlFor={`sim-${t.id}`} className="flex min-w-0 items-center gap-2">
                      <span
                        className="shrink-0 rounded-[3px] px-1.5 py-px text-[10px] font-bold text-white"
                        style={{ background: t.color }}
                      >
                        {t.partyCode}
                      </span>
                      <span className="truncate font-semibold">{t.shortLabel}</span>
                    </label>
                    <span className="num shrink-0 text-xs font-bold">
                      <span style={{ color: t.color }}>{fmtPts(val)} pts</span>
                      <span className="ml-2 font-normal text-muted">→ {fmtPct(curZoneShares[t.id] ?? 0)}</span>
                    </span>
                  </div>
                  <input
                    id={`sim-${t.id}`}
                    type="range"
                    min={-25}
                    max={25}
                    step={1}
                    value={val}
                    onChange={(e) => setZoneSwing(activeZone, t.id, Number(e.target.value))}
                    className="slider"
                    style={sliderStyle(val, -25, 25, t.color)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Live regional chart */}
        <div className="card flex min-w-0 flex-col justify-between p-5">
          <div>
            <p className="kicker">Live zonal breakdown</p>
            <h3 className="font-serif text-xl font-bold">Simulated share by geopolitical zone</h3>
            <p className="mt-1 text-xs text-muted">
              Based on INEC&apos;s {fmtCompact(result.totalRegistered)} verified 2027 register with NDC mapped to 2023 LP
              + NNPP combined bases.
            </p>
            <div className="mt-4">
              <RegionalStackChart data={result.zoneShares} tickets={tickets} />
            </div>
          </div>
          <p className="mt-4 border-t border-dashed border-rule pt-3 text-[11px] text-muted">
            Constitutional rule: To win outright in Round 1, a ticket needs a national plurality{" "}
            <strong className="text-ink">and</strong> at least 25% of votes cast in two-thirds of the 36 states (24
            states).
          </p>
        </div>
      </div>
    </div>
  );
}
