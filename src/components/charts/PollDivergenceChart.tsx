"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFrame, axisTick } from "@/components/charts/ChartFrame";
import { SourceLink } from "@/components/ui/SourceLink";
import {
  ACTUALS_2023,
  POLLS_2023_DATA,
  actualAll5National,
  normalizedAll5National,
} from "@/lib/election2023";
import { fmtDate, fmtInt, fmtPct, fmtPts } from "@/lib/format";
import { PARTY_KEYS_2023, type PartyKey2023 } from "@/types/election";

interface DivRow {
  id: string;
  pollster: string;
  shortPollster: string;
  diff: number;
  predicted: number;
  actual: number;
  sampleSize: number;
  fieldDates: string;
  publishDate: string;
  marginOfError: number;
  methodology: string;
  sourceUrl: string;
}

export function PollDivergenceChart({
  selectedParty,
  scopeLabel,
  isSubNational,
}: {
  selectedParty: PartyKey2023 | "all";
  scopeLabel: string;
  isSubNational: boolean;
}) {
  const [party, setParty] = useState<PartyKey2023>("APC");
  const activeParty: PartyKey2023 = selectedParty !== "all" ? selectedParty : party;
  const actual5 = useMemo(() => actualAll5National(), []);

  const rows: DivRow[] = useMemo(() => {
    const act = actual5[activeParty];
    return POLLS_2023_DATA.map((p) => {
      const pred = normalizedAll5National(p)[activeParty];
      const diff = Number((pred - act).toFixed(1));
      const shortPollster = p.pollsterName
        .replace(" / ANAP Foundation", " / ANAP")
        .replace(" / EiE Nigeria (Final)", " / EiE")
        .replace(" (Dec 2022)", " ('22)");
      return {
        id: p.id,
        pollster: p.pollsterName,
        shortPollster,
        diff,
        predicted: Number(pred.toFixed(1)),
        actual: Number(act.toFixed(1)),
        sampleSize: p.sampleSize,
        fieldDates: p.fieldDates,
        publishDate: p.publishDate,
        marginOfError: p.marginOfError,
        methodology: p.methodology,
        sourceUrl: p.sourceUrl,
      };
    }).sort((a, b) => b.diff - a.diff);
  }, [activeParty, actual5]);

  const maxAbs = Math.max(20, Math.ceil(Math.max(...rows.map((r) => Math.abs(r.diff))) / 10) * 10);
  const meta = ACTUALS_2023.candidates[activeParty];

  const renderTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: readonly { payload?: DivRow }[];
  }) => {
    const d = payload?.[0]?.payload;
    if (!active || !d) return null;
    const over = d.diff > 0;
    return (
      <div className="max-w-xs rounded-md bg-ink px-3.5 py-2.5 text-xs text-white shadow-xl">
        <p className="font-serif text-sm font-bold text-emerald-300">{d.pollster}</p>
        <p className="mt-1 text-white/80">
          {meta.shortName} ({meta.partyCode}): Predicted <strong className="num text-white">{fmtPct(d.predicted)}</strong>{" "}
          vs. INEC <strong className="num text-white">{fmtPct(d.actual)}</strong>
        </p>
        <p className={`num mt-1 font-bold ${over ? "text-red-300" : "text-sky-300"}`}>
          {fmtPts(d.diff)} pts ({over ? "Overestimated" : "Underestimated"})
        </p>
        <p className="mt-1.5 border-t border-white/15 pt-1.5 text-[10px] text-white/65">
          n={fmtInt(d.sampleSize)} · ±{d.marginOfError}% MoE · {d.methodology}
          <br />
          Field: {d.fieldDates} · Published {fmtDate(d.publishDate)}
        </p>
      </div>
    );
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="kicker text-naija">Poll Divergence from 0%</p>
          <h3 className="mt-0.5 font-serif text-xl font-bold">
            Over- and Under-estimation on {meta.shortName} ({meta.partyCode})
          </h3>
          <p className="mt-1 text-xs text-muted">
            <span className="font-semibold text-[#cf2e2e]">Right (+ red)</span> = poll overestimated candidate ·{" "}
            <span className="font-semibold text-[#1f5fbf]">Left (− blue)</span> = poll underestimated candidate
          </p>
        </div>
        {selectedParty === "all" && (
          <div className="flex flex-wrap gap-1.5">
            {PARTY_KEYS_2023.map((k) => {
              const c = ACTUALS_2023.candidates[k];
              const active = activeParty === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setParty(k)}
                  className={`chip cursor-pointer ${
                    active ? "border-transparent text-white" : "border-rule bg-white text-muted hover:border-ink/40"
                  }`}
                  style={active ? { background: c.color } : undefined}
                >
                  {c.partyCode}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isSubNational && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-rule bg-paper px-3 py-2 text-xs">
          <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
            National Only
          </span>
          <span className="text-muted">
            Tracked 2023 pollsters did not publish certified breakdowns for <strong className="text-ink">{scopeLabel}</strong>; showing national divergence.
          </span>
        </div>
      )}

      <div className="min-w-0">
        <ChartFrame height={290}>
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 20, left: 8, bottom: 4 }} barSize={20}>
            <CartesianGrid horizontal={false} stroke="#e3ded3" />
            <XAxis
              type="number"
              domain={[-maxAbs, maxAbs]}
              tickFormatter={(v) => `${Number(v) > 0 ? "+" : ""}${v}%`}
              tick={axisTick}
              axisLine={{ stroke: "#e3ded3" }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="shortPollster"
              width={132}
              tick={{ ...axisTick, fill: "#141414", fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
            />
            <ReferenceLine x={0} stroke="#141414" strokeWidth={2} />
            <Tooltip content={renderTooltip} cursor={{ fill: "rgba(20,20,20,0.04)" }} />
            <Bar dataKey="diff" radius={[3, 3, 3, 3]} animationDuration={850}>
              {rows.map((r) => (
                <Cell key={r.id} fill={r.diff >= 0 ? "#cf2e2e" : "#1f5fbf"} />
              ))}
            </Bar>
          </BarChart>
        </ChartFrame>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-dashed border-rule pt-3 text-[11px] text-muted">
        <span className="font-semibold text-ink">Sources:</span>
        {rows.map((r) => (
          <span key={r.id} className="group inline-flex">
            <SourceLink href={r.sourceUrl} className="text-[11px]">
              {r.shortPollster}
            </SourceLink>
          </span>
        ))}
      </div>
    </div>
  );
}
