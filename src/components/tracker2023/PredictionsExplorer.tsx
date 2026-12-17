"use client";

import { useMemo, useState } from "react";
import { AccuracyLeaderboard } from "@/components/AccuracyLeaderboard";
import { PollDivergenceChart } from "@/components/charts/PollDivergenceChart";
import { TurnoutGapChart, type TurnoutGapRow } from "@/components/charts/TurnoutGapChart";
import { HeadToHeadComparison } from "@/components/tracker2023/HeadToHeadComparison";
import { MethodologyBreakdown } from "@/components/tracker2023/MethodologyBreakdown";
import { AnimatedBar } from "@/components/ui/AnimatedBar";
import { SectionHeading } from "@/components/ui/Section";
import { SourceLink } from "@/components/ui/SourceLink";
import { Tooltip } from "@/components/ui/Tooltip";
import { ZONE_SHORT, ZONES, type Zone } from "@/data/zones";
import {
  ACTUALS_2023,
  POLLS_2023_DATA,
  actualSharesForScope,
  calcTurnoutPct,
  calcUncastMargin,
  scopeTurnoutSummary,
  scorePolls2023,
  statesForZone,
} from "@/lib/election2023";
import { fmtCompact, fmtInt, fmtPct, fmtPts } from "@/lib/format";
import { rankedKeys } from "@/lib/stats";
import {
  MAJOR_PARTY_KEYS_2023,
  type PartyKey2023,
  type StateResult2023Record,
} from "@/types/election";

type MajorKey = Exclude<PartyKey2023, "OTHERS">;
type SortKey = "state" | "registered" | "cast" | "gap" | "turnout" | "share";

function errorCellStyle(e: number) {
  const a = Math.min(Math.abs(e) / 30, 0.85);
  return {
    background: e > 0 ? `rgba(207,46,46,${a})` : `rgba(31,95,191,${a})`,
    color: a > 0.45 ? "#fff" : "#141414",
  };
}

function CandidatePill2023({ partyKey, showParty = true }: { partyKey: MajorKey; showParty?: boolean }) {
  const c = ACTUALS_2023.candidates[partyKey];
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
      <span className="font-semibold">{c.shortName}</span>
      {showParty && (
        <span
          className="rounded-[3px] px-1.5 py-px text-[10px] font-bold tracking-wider text-white"
          style={{ background: c.color }}
        >
          {c.partyCode}
        </span>
      )}
    </span>
  );
}

export function PredictionsExplorer() {
  const [pollster, setPollster] = useState<string>("all");
  const [candidate, setCandidate] = useState<MajorKey | "all">("all");
  const [zone, setZone] = useState<Zone | "all">("all");
  const [state, setState] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("registered");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);

  const keys: MajorKey[] = candidate === "all" ? MAJOR_PARTY_KEYS_2023 : [candidate];
  const scope = useMemo(() => ({ zone, state }), [zone, state]);
  const scores = useMemo(() => scorePolls2023(scope, keys), [scope, keys]);
  const actual = useMemo(() => actualSharesForScope(scope), [scope]);
  const turnout = useMemo(() => scopeTurnoutSummary(scope), [scope]);

  const shownScores = pollster === "all" ? scores : scores.filter((s) => s.poll.id === pollster);

  const scopeLabel = state !== "all" ? state : zone !== "all" ? zone : "National";
  const isSubNational = zone !== "all" || state !== "all";
  const scopeWinner = rankedKeys(actual, MAJOR_PARTY_KEYS_2023)[0];
  const avgErr = shownScores.reduce((a, s) => a + s.mae, 0) / Math.max(1, shownScores.length);
  const calledCount = shownScores.filter((s) => s.calledWinner).length;

  const statesInZone = useMemo(() => statesForZone(zone), [zone]);
  const tableStates = state === "all" ? statesInZone : ACTUALS_2023.states.filter((s) => s.state === state);

  // Voter Turnout Gap Chart rows: 6 geopolitical zones when National, or states in the selected zone/state
  const turnoutGapRows: TurnoutGapRow[] = useMemo(() => {
    if (!isSubNational) {
      return ZONES.map((z) => {
        const zr = ACTUALS_2023.zones[z];
        return {
          label: z,
          registered: zr.totalRegisteredVoters,
          cast: zr.totalVotesCast,
          uncastMargin: calcUncastMargin(zr),
          turnoutPct: calcTurnoutPct(zr),
        };
      });
    }
    return tableStates.map((s) => ({
      label: s.state,
      registered: s.totalRegisteredVoters,
      cast: s.totalVotesCast,
      uncastMargin: calcUncastMargin(s),
      turnoutPct: calcTurnoutPct(s),
    }));
  }, [isSubNational, tableStates]);

  const sortedStates = useMemo(() => {
    const winnerOf = (s: StateResult2023Record): MajorKey =>
      rankedKeys(
        {
          APC: s.results.APC.percentage,
          PDP: s.results.PDP.percentage,
          LP: s.results.LP.percentage,
          NNPP: s.results.NNPP.percentage,
        },
        MAJOR_PARTY_KEYS_2023,
      )[0];

    const val = (s: StateResult2023Record): number | string => {
      switch (sortKey) {
        case "state":
          return s.state;
        case "registered":
          return s.totalRegisteredVoters;
        case "cast":
          return s.totalVotesCast;
        case "gap":
          return calcUncastMargin(s);
        case "turnout":
          return calcTurnoutPct(s);
        case "share":
          return candidate === "all" ? s.results[winnerOf(s)].percentage : s.results[candidate].percentage;
      }
    };
    return [...tableStates].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      return (typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sortDir;
    });
  }, [tableStates, sortKey, sortDir, candidate]);

  const toggleSort = (k: SortKey) => {
    if (k === sortKey) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortKey(k);
      setSortDir(k === "state" ? 1 : -1);
    }
  };

  const reset = () => {
    setPollster("all");
    setCandidate("all");
    setZone("all");
    setState("all");
  };
  const filtersActive = pollster !== "all" || candidate !== "all" || zone !== "all" || state !== "all";
  const selectedPoll = POLLS_2023_DATA.find((p) => p.id === pollster);

  const SortTh = ({ k, children, className = "" }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={`px-3 py-2 font-semibold ${className}`}>
      <button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 transition hover:text-ink">
        {children}
        <span className={`text-[9px] transition ${sortKey === k ? "opacity-100" : "opacity-25"}`}>
          {sortKey === k && sortDir === 1 ? "▲" : "▼"}
        </span>
      </button>
    </th>
  );

  return (
    <div className="space-y-14">
      {/* 1. Head-to-Head Pollster Comparison */}
      <section>
        <SectionHeading
          id="head-to-head"
          kicker="Head-to-Head Comparison"
          title="Compare 2 or 3 pollsters side-by-side against INEC"
          dek="Measure each pollster's national prediction against INEC's certified 2023 outcome across APC, PDP, LP, NNPP, and Others."
        />
        <HeadToHeadComparison />
      </section>

      {/* 2. Methodology & Accuracy Breakdown */}
      <section>
        <SectionHeading
          id="methodology"
          kicker="Survey Mode Audit"
          title="Methodology and Accuracy Breakdown"
          dek="Did face-to-face and mixed-mode interviews outperform phone (CATI) and smartphone-app polls in 2023?"
        />
        <MethodologyBreakdown />
      </section>

      {/* 3. State & Geopolitical Zone Explorer */}
      <section className="space-y-8">
        <SectionHeading
          id="explorer"
          kicker="State and Geopolitical Zone Explorer"
          title="Slice 2023 poll divergence, turnout gaps and state results"
          dek="Filter by pollster, candidate, geopolitical zone, or any of the 36 states + FCT."
        />

        {/* Filter bar */}
        <div className="card p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end">
            <label className="block">
              <span className="kicker mb-1 block">Pollster</span>
              <select className="select" value={pollster} onChange={(e) => setPollster(e.target.value)}>
                <option value="all">All pollsters ({POLLS_2023_DATA.length})</option>
                {POLLS_2023_DATA.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.pollsterName}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="kicker mb-1 block">Candidate / Party</span>
              <select className="select" value={candidate} onChange={(e) => setCandidate(e.target.value as MajorKey | "all")}>
                <option value="all">All candidates</option>
                {MAJOR_PARTY_KEYS_2023.map((k) => {
                  const c = ACTUALS_2023.candidates[k];
                  return (
                    <option key={k} value={k}>
                      {c.candidateName}
                      {c.runningMate ? ` / ${c.runningMate}` : ""} ({c.partyCode})
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="block">
              <span className="kicker mb-1 block">Geopolitical zone</span>
              <select
                className="select"
                value={zone}
                onChange={(e) => {
                  setZone(e.target.value as Zone | "all");
                  setState("all");
                }}
              >
                <option value="all">All zones (National)</option>
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="kicker mb-1 block">State</span>
              <select className="select" value={state} onChange={(e) => setState(e.target.value)}>
                <option value="all">{zone === "all" ? "All 36 states + FCT" : `All ${zone} states`}</option>
                {statesInZone.map((s) => (
                  <option key={s.state} value={s.state}>
                    {s.state}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={reset}
              disabled={!filtersActive}
              className="h-9 rounded-md border-2 border-ink px-4 text-sm font-bold transition enabled:hover:bg-ink enabled:hover:text-white enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
            >
              Reset
            </button>
          </div>

          {/* Zone quick chips */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(["all", ...ZONES] as const).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => {
                  setZone(z);
                  setState("all");
                }}
                className={`chip cursor-pointer ${
                  zone === z ? "border-ink bg-ink text-white" : "border-rule bg-white text-muted hover:border-ink/40 hover:text-ink"
                }`}
              >
                {z === "all" ? "Nigeria" : ZONE_SHORT[z]}
                {z !== "all" && <span className="hidden font-normal sm:inline">· {z}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card min-w-0 p-4">
            <p className="kicker truncate">INEC winner · {scopeLabel}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <CandidatePill2023 partyKey={scopeWinner} />
              <span className="num font-serif text-xl font-bold xl:text-2xl">{fmtPct(actual[scopeWinner])}</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">Share of top-four vote</p>
          </div>
          <div className="card min-w-0 p-4">
            <p className="kicker truncate">Avg. pollster error</p>
            <p className="num mt-2 font-serif text-xl font-bold xl:text-2xl">±{avgErr.toFixed(1)} pts</p>
            <p className="mt-1 text-[11px] text-muted">
              {candidate === "all" ? "Across top four candidates" : `On ${ACTUALS_2023.candidates[candidate].shortName} only`}
            </p>
          </div>
          <div className="card min-w-0 p-4">
            <p className="kicker truncate">Called the winner</p>
            <p className="num mt-2 font-serif text-xl font-bold xl:text-2xl">
              {calledCount}
              <span className="text-base text-muted"> / {shownScores.length}</span>
            </p>
            <AnimatedBar
              key={`${scopeLabel}-${pollster}`}
              value={calledCount}
              max={Math.max(1, shownScores.length)}
              color="#008751"
              height={5}
              className="mt-2"
            />
          </div>
          <div className="card min-w-0 p-4">
            <p className="kicker truncate">Registered vs. cast · {scopeLabel}</p>
            <p className="num mt-2 font-serif text-xl font-bold xl:text-2xl">{fmtPct(turnout.turnoutPct)}</p>
            <p className="num mt-1 text-[11px] text-muted">
              {fmtCompact(turnout.cast)} of {fmtCompact(turnout.registered)} · gap{" "}
              <strong className="text-red-700">{fmtCompact(turnout.uncastMargin)}</strong>
            </p>
          </div>
        </div>

        {/* Divergence Chart + Scorecard */}
        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          <div className="min-w-0 space-y-4">
            <PollDivergenceChart
              selectedParty={candidate}
              scopeLabel={scopeLabel}
              isSubNational={isSubNational}
            />
            {selectedPoll && (
              <div className="group card-hover grid animate-fade-up gap-3 rounded-md border-l-4 border-ink bg-white p-4 text-sm sm:grid-cols-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-2 sm:col-span-4">
                  <SourceLink href={selectedPoll.sourceUrl} className="text-base">
                    {selectedPoll.pollsterName}
                  </SourceLink>
                  <span className="text-xs text-muted">{selectedPoll.organizationType}</span>
                </div>
                <div>
                  <p className="kicker">Fieldwork</p>
                  <p className="font-semibold">{selectedPoll.fieldDates}</p>
                </div>
                <div>
                  <p className="kicker">Sample / MoE</p>
                  <p className="num font-semibold">
                    n={fmtInt(selectedPoll.sampleSize)} (±{selectedPoll.marginOfError}%)
                  </p>
                </div>
                <div>
                  <p className="kicker">Undecided</p>
                  <p className="num font-semibold">{selectedPoll.undecidedPercentage}%</p>
                </div>
                <div>
                  <p className="kicker">Method</p>
                  <p className="font-semibold">{selectedPoll.methodology}</p>
                </div>
                <p className="text-muted sm:col-span-4">{selectedPoll.note}</p>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="card p-5">
              <p className="kicker text-naija">Accuracy Scorecard</p>
              <h3 className="mt-0.5 font-serif text-xl font-bold">Pollster Ranking (A+ to F)</h3>
              <p className="mt-1 mb-3 text-xs text-muted">
                Click a row to inspect methodology details; click any pollster name to open the original report.
              </p>
              <AccuracyLeaderboard
                scores={scores}
                highlight={pollster}
                compact
                onSelect={(id) => setPollster((p) => (p === id ? "all" : id))}
              />
              <p className="mt-3 border-t border-dashed border-rule pt-2.5 text-[11px] text-muted">
                Grades: <strong className="text-ink">A+ &lt;1.5</strong> · A &lt;3.5 · B &lt;6.5 · C &lt;10 · D &lt;15 · F
                ≥15 pts MAE
              </p>
            </div>
          </div>
        </div>

        {/* Error matrix */}
        <div>
          <SectionHeading
            kicker="Error Matrix"
            title="Predicted % minus Actual INEC %"
            dek={
              <>
                Exact difference in percentage points.{" "}
                <span className="font-semibold text-[#cf2e2e]">Red = overestimated</span>,{" "}
                <span className="font-semibold text-[#1f5fbf]">blue = underestimated</span>.
              </>
            }
          />
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b-2 border-ink text-left text-xs text-muted">
                  <th className="px-4 py-2.5 font-semibold">Pollster</th>
                  {keys.map((k) => {
                    const c = ACTUALS_2023.candidates[k];
                    return (
                      <th key={k} className="px-3 py-2.5 text-center font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          {c.shortName}
                          <span
                            className="rounded-[3px] px-1.5 py-px text-[10px] font-bold text-white"
                            style={{ background: c.color }}
                          >
                            {c.partyCode}
                          </span>
                        </span>
                      </th>
                    );
                  })}
                  <th className="px-3 py-2.5 text-right font-semibold">Score / MAE</th>
                </tr>
              </thead>
              <tbody>
                {shownScores.map((s) => (
                  <tr key={s.poll.id} className="group border-b border-rule transition-colors last:border-0 hover:bg-paper">
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <SourceLink href={s.poll.sourceUrl}>{s.poll.pollsterName}</SourceLink>
                        {s.nationalOnlyForScope && (
                          <span className="rounded-full border border-rule bg-paper px-2 py-0.5 text-[10px] font-bold tracking-wider text-muted uppercase">
                            National Only
                          </span>
                        )}
                      </div>
                    </td>
                    {s.errors && s.predicted ? (
                      keys.map((k) => (
                        <td key={k} className="px-2 py-1.5 text-center">
                          <Tooltip content={`Predicted ${fmtPct(s.predicted![k])} · Actual ${fmtPct(s.actual[k])}`}>
                            <span
                              className="num inline-block min-w-16 cursor-help rounded px-2 py-1 text-xs font-bold transition-transform duration-150 hover:scale-110"
                              style={errorCellStyle(s.errors![k])}
                            >
                              {fmtPts(s.errors![k])}
                            </span>
                          </Tooltip>
                        </td>
                      ))
                    ) : (
                      <td colSpan={keys.length} className="px-3 py-2 text-center text-xs text-muted">
                        National Only — no published {scopeLabel} breakdown
                      </td>
                    )}
                    <td className="num px-3 py-2.5 text-right text-xs">
                      <strong className="text-ink">{s.accuracyScore.toFixed(0)}/100</strong>{" "}
                      <span className="text-muted">
                        (±{s.mae.toFixed(1)}
                        {s.nationalOnlyForScope ? " nat." : ""})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Turnout Gap Chart + State-level Table */}
        <div className="space-y-6">
          <SectionHeading
            id="states"
            kicker="Voter Turnout Gap and State Table"
            title={`Registered vs. Cast and Uncast Margin · ${scopeLabel}`}
            dek="Click any state row below to isolate its INEC turnout and candidate results."
          />

          <TurnoutGapChart
            rows={turnoutGapRows}
            title={
              isSubNational
                ? `State Turnout Gap · ${scopeLabel}`
                : "Geopolitical Zone Turnout Gap · All 6 Zones"
            }
          />

          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b-2 border-ink text-left text-xs text-muted">
                  <SortTh k="state" className="pl-4">State</SortTh>
                  <th className="px-3 py-2 font-semibold">Zone</th>
                  <SortTh k="registered" className="text-right">Registered</SortTh>
                  <SortTh k="cast" className="text-right">Votes Cast</SortTh>
                  <SortTh k="gap" className="text-right">Uncast Margin</SortTh>
                  <SortTh k="turnout">Turnout</SortTh>
                  <SortTh k="share">
                    {candidate === "all" ? "Winner" : `${ACTUALS_2023.candidates[candidate].shortName} share`}
                  </SortTh>
                </tr>
              </thead>
              <tbody>
                {sortedStates.map((s) => {
                  const w = rankedKeys(
                    {
                      APC: s.results.APC.percentage,
                      PDP: s.results.PDP.percentage,
                      LP: s.results.LP.percentage,
                      NNPP: s.results.NNPP.percentage,
                    },
                    MAJOR_PARTY_KEYS_2023,
                  )[0];
                  const t = calcTurnoutPct(s);
                  const active = state === s.state;
                  return (
                    <tr
                      key={s.state}
                      onClick={() => setState(active ? "all" : s.state)}
                      className={`cursor-pointer border-b border-rule transition-colors last:border-0 ${active ? "bg-emerald-50" : "hover:bg-paper"}`}
                    >
                      <td className="py-2 pr-3 pl-4 font-semibold">{s.state}</td>
                      <td className="px-3 py-2 text-xs text-muted">{ZONE_SHORT[s.zone]}</td>
                      <td className="num px-3 py-2 text-right">{fmtInt(s.totalRegisteredVoters)}</td>
                      <td className="num px-3 py-2 text-right">{fmtInt(s.totalVotesCast)}</td>
                      <td className="num px-3 py-2 text-right text-red-700">{fmtInt(calcUncastMargin(s))}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <AnimatedBar value={t} max={60} color="#008751" height={6} className="w-20" />
                          <span className="num text-xs font-semibold">{t.toFixed(1)}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        {candidate === "all" ? (
                          <span className="inline-flex items-center gap-2 text-xs">
                            <CandidatePill2023 partyKey={w} showParty={false} />
                            <span className="num text-muted">{s.results[w].percentage.toFixed(0)}%</span>
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <AnimatedBar
                              value={s.results[candidate].percentage}
                              color={ACTUALS_2023.candidates[candidate].color}
                              height={6}
                              className="w-20"
                            />
                            <span className="num text-xs font-semibold">{s.results[candidate].percentage.toFixed(0)}%</span>
                            {w === candidate && <span className="text-[10px] font-bold text-emerald-700">WON</span>}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink bg-paper/60 text-xs font-bold">
                  <td className="py-2 pr-3 pl-4" colSpan={2}>
                    Total · {scopeLabel}
                  </td>
                  <td className="num px-3 py-2 text-right">{fmtInt(turnout.registered)}</td>
                  <td className="num px-3 py-2 text-right">{fmtInt(turnout.cast)}</td>
                  <td className="num px-3 py-2 text-right text-red-700">{fmtInt(turnout.uncastMargin)}</td>
                  <td className="num px-3 py-2">{fmtPct(turnout.turnoutPct)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
