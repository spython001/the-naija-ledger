"use client";

import { useElection2027 } from "@/components/Election2027Provider";
import { ACTUALS_2023, calcTurnoutPct, calcUncastMargin } from "@/lib/election2023";
import { computeTurnout2027 } from "@/lib/election2027";
import { fmtCompact, fmtInt, fmtPct } from "@/lib/format";
import { AnimatedBar } from "./ui/AnimatedBar";
import { TbdBadge } from "./ui/TbdBadge";
import { Tooltip } from "./ui/Tooltip";

type Metric = {
  key: string;
  label: string;
  hint: string;
  v23: number | null;
  v27: number | null;
  fmt: (n: number) => string;
  deltaFmt: (cur: number, prev: number) => string;
  tone?: string;
};

function YearTag({ year, pending }: { year: number; pending?: boolean }) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-sm px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
        pending ? "border border-dashed border-ink/30 text-muted" : "bg-ink text-white"
      }`}
    >
      {year}
    </span>
  );
}

export function TurnoutCard() {
  const { data } = useElection2027();
  const nat23 = ACTUALS_2023.national;
  const reg23 = nat23.totalRegisteredVoters;
  const cast23 = nat23.totalVotesCast;
  const gap23 = calcUncastMargin(nat23);
  const t23 = calcTurnoutPct(nat23);

  const stats27 = computeTurnout2027(data.voterStats);
  const t27 = stats27.turnoutPct;
  const hasAny27 = stats27.registered != null || stats27.cast != null;
  const voted23 = Math.round(t23);

  const metrics: Metric[] = [
    {
      key: "registered",
      label: "Total Registered Voters",
      hint: "Names on INEC's final voter register for the cycle",
      v23: reg23,
      v27: stats27.registered,
      fmt: fmtInt,
      deltaFmt: (c, p) => `${c >= p ? "+" : "−"}${fmtCompact(Math.abs(c - p))} (${(((c - p) / p) * 100).toFixed(1)}%)`,
    },
    {
      key: "cast",
      label: "Total Votes Cast",
      hint: "All ballots cast (valid + rejected) in the presidential race",
      v23: cast23,
      v27: stats27.cast,
      fmt: fmtInt,
      deltaFmt: (c, p) => `${c >= p ? "+" : "−"}${fmtCompact(Math.abs(c - p))} (${(((c - p) / p) * 100).toFixed(1)}%)`,
    },
    {
      key: "gap",
      label: "Margin / Gap",
      hint: "Registered voters minus votes cast — eligible voters who stayed home",
      v23: gap23,
      v27: stats27.uncastMargin,
      fmt: fmtInt,
      deltaFmt: (c, p) => `${c >= p ? "+" : "−"}${fmtCompact(Math.abs(c - p))}`,
      tone: "#b42318",
    },
    {
      key: "turnout",
      label: "Turnout %",
      hint: "Votes cast ÷ registered voters",
      v23: t23,
      v27: t27,
      fmt: (n) => fmtPct(n, 2),
      deltaFmt: (c, p) => `${c >= p ? "+" : "−"}${Math.abs(c - p).toFixed(1)} pts`,
    },
  ];

  return (
    <section className="card overflow-hidden shadow-[0_1px_0_#141414]" aria-labelledby="turnout-title">
      <div className="flex flex-col gap-3 bg-ink px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-emerald-300 uppercase">
            INEC Voter Participation and Turnout
          </p>
          <h2 id="turnout-title" className="mt-0.5 font-serif text-xl font-bold sm:text-2xl">
            Registered vs. Cast: 2023 compared with 2027
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> 2023 · Certified
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1">
            <span
              className={`h-1.5 w-1.5 rounded-full ${hasAny27 ? "bg-emerald-400" : "animate-pulse bg-amber-400"}`}
            />{" "}
            {hasAny27 ? "2027 · Live data" : "2027 · Awaiting INEC"}
          </span>
        </div>
      </div>

      {/* Responsive 4-column grid with stacked year pills and min-w-0 so 8-digit numbers never cross borders */}
      <div className="grid grid-cols-1 divide-y divide-rule sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        {metrics.map((m, i) => (
          <div
            key={m.key}
            className={`group min-w-0 p-4 transition-colors hover:bg-paper xl:p-5 ${
              i >= 2 ? "sm:border-t sm:border-rule lg:border-t-0" : ""
            }`}
          >
            <div className="flex items-center gap-1.5">
              <p className="kicker truncate">{m.label}</p>
              <Tooltip content={m.hint}>
                <span className="inline-flex h-4 w-4 shrink-0 cursor-help items-center justify-center rounded-full border border-rule text-[9px] font-bold text-muted transition group-hover:border-ink/40">
                  i
                </span>
              </Tooltip>
            </div>

            <div className="mt-3.5 space-y-3">
              {/* 2023 block — pill stacked cleanly above value */}
              <div className="flex flex-col items-start gap-1">
                <YearTag year={2023} />
                <span
                  className="num font-serif text-xl leading-tight font-bold tabular-nums xl:text-2xl"
                  style={{ color: m.tone }}
                >
                  {m.v23 != null ? m.fmt(m.v23) : <TbdBadge />}
                </span>
              </div>

              {/* 2027 block — pill stacked cleanly above value */}
              <div className="flex flex-col items-start gap-1">
                <YearTag year={2027} pending={m.v27 == null} />
                {m.v27 != null ? (
                  <span
                    className="num font-serif text-xl leading-tight font-bold tabular-nums xl:text-2xl"
                    style={{ color: m.tone }}
                  >
                    {m.fmt(m.v27)}
                  </span>
                ) : (
                  <TbdBadge />
                )}
              </div>
            </div>

            {m.key === "turnout" && (
              <div className="mt-4 space-y-1.5">
                <AnimatedBar value={t23} color="#008751" height={7} label="2023 turnout" />
                {t27 != null ? (
                  <AnimatedBar value={t27} color="#141414" height={7} delay={200} label="2027 turnout" />
                ) : (
                  <div className="hatch h-[7px] w-full rounded-full" aria-label="2027 turnout pending" />
                )}
              </div>
            )}

            <p className="mt-4 border-t border-dashed border-rule pt-2 text-xs text-muted">
              Change vs. 2023:{" "}
              {m.v23 != null && m.v27 != null ? (
                <strong className="num text-ink">{m.deltaFmt(m.v27, m.v23)}</strong>
              ) : (
                <span className="font-semibold text-amber-700">pending</span>
              )}
            </p>
          </div>
        ))}
      </div>

      {/* Participation pictogram */}
      <div className="grid gap-6 border-t border-rule bg-paper/60 px-5 py-5 md:grid-cols-2">
        <div>
          <p className="text-sm">
            <strong className="font-serif text-lg">{voted23} of every 100</strong>{" "}
            <span className="text-muted">registered Nigerians voted in 2023.</span>
          </p>
          <div className="mt-3 grid w-fit grid-cols-[repeat(25,minmax(0,1fr))] gap-[3px]" aria-hidden>
            {Array.from({ length: 100 }, (_, i) => (
              <span
                key={i}
                className={`h-2.5 w-2.5 rounded-[2px] transition-transform duration-200 hover:scale-150 ${
                  i < voted23 ? "bg-naija" : "bg-track"
                }`}
              />
            ))}
          </div>
        </div>
        <div>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <strong className="font-serif text-lg">2027:</strong>
            {t27 != null ? (
              <span className="text-muted">{Math.round(t27)} of every 100 registered voters cast a ballot.</span>
            ) : (
              <>
                <span className="text-muted">participation figures not yet released</span>
                <TbdBadge size="sm" />
              </>
            )}
          </p>
          <div className="mt-3 grid w-fit grid-cols-[repeat(25,minmax(0,1fr))] gap-[3px]" aria-hidden>
            {Array.from({ length: 100 }, (_, i) => (
              <span
                key={i}
                className={`h-2.5 w-2.5 rounded-[2px] ${
                  t27 != null ? (i < Math.round(t27) ? "bg-ink" : "bg-track") : "hatch"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <p className="border-t border-rule px-5 py-2.5 text-[11px] text-muted">
        Sources: {ACTUALS_2023.source}. 2027: {data.voterStats.source} — fields marked ⏳ TBD will populate upon
        official INEC release.
      </p>
    </section>
  );
}
