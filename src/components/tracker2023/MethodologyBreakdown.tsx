"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFrame, axisTick } from "@/components/charts/ChartFrame";
import { SourceLink } from "@/components/ui/SourceLink";
import { methodologyBreakdown2023, type MethodologyStat } from "@/lib/election2023";
import { fmtInt } from "@/lib/format";

export function MethodologyBreakdown() {
  const groups = useMemo(() => methodologyBreakdown2023(), []);

  const renderTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: readonly { payload?: MethodologyStat }[];
  }) => {
    const g = payload?.[0]?.payload;
    if (!active || !g) return null;
    const totalSample = g.polls.reduce((a, p) => a + p.poll.sampleSize, 0);
    return (
      <div className="max-w-xs rounded-md bg-ink px-3.5 py-2.5 text-xs text-white shadow-xl">
        <p className="font-serif text-sm font-bold text-emerald-300">{g.group}</p>
        <p className="num mt-1">
          Avg. Absolute Error: <strong>±{g.avgMae.toFixed(1)} pts</strong> · Avg. Score:{" "}
          <strong>{g.avgScore.toFixed(0)}/100</strong>
        </p>
        <p className="mt-1 text-[11px] text-white/75">
          {g.polls.length} poll{g.polls.length > 1 ? "s" : ""} · combined n={fmtInt(totalSample)}
        </p>
        <ul className="mt-1.5 space-y-0.5 border-t border-white/15 pt-1.5 text-[10px] text-white/75">
          {g.polls.map((p) => (
            <li key={p.poll.id}>
              • {p.poll.pollsterName}: ±{p.mae.toFixed(1)} pts (n={fmtInt(p.poll.sampleSize)})
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="card p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div className="min-w-0">
          <p className="kicker text-naija">Methodology and Accuracy Breakdown</p>
          <h3 className="mt-0.5 font-serif text-xl font-bold">Which polling method came closest to INEC?</h3>
          <p className="mt-1 mb-4 text-xs text-muted">
            Average absolute error (percentage points per candidate) grouped by survey mode. Shorter bars = higher
            accuracy.
          </p>
          <ChartFrame height={220}>
            <BarChart data={groups} layout="vertical" margin={{ top: 4, right: 20, left: 6, bottom: 4 }} barSize={22}>
              <CartesianGrid horizontal={false} stroke="#e3ded3" />
              <XAxis
                type="number"
                tickFormatter={(v) => `±${v}`}
                tick={axisTick}
                axisLine={false}
                tickLine={false}
                domain={[0, "auto"]}
              />
              <YAxis
                type="category"
                dataKey="group"
                width={158}
                tick={{ ...axisTick, fill: "#141414", fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={renderTooltip} cursor={{ fill: "rgba(20,20,20,0.04)" }} />
              <Bar dataKey="avgMae" name="Avg. Absolute Error" radius={[0, 4, 4, 0]} animationDuration={850}>
                {groups.map((g) => (
                  <Cell key={g.group} fill={g.color} />
                ))}
              </Bar>
            </BarChart>
          </ChartFrame>
        </div>

        <div className="space-y-2.5">
          {groups.map((g) => (
            <div key={g.group} className="rounded-md border border-rule bg-paper/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-bold">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: g.color }} />
                  {g.group}
                </span>
                <span className="num text-xs font-bold">±{g.avgMae.toFixed(1)} pts avg</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                {g.polls.map((p) => (
                  <span key={p.poll.id} className="group inline-flex items-center gap-1">
                    <SourceLink href={p.poll.sourceUrl} className="text-[11px]">
                      {p.poll.pollsterName}
                    </SourceLink>
                    <span className="num">(±{p.mae.toFixed(1)})</span>
                  </span>
                ))}
              </div>
            </div>
          ))}

          {/* Qualitative Analyst Forecast row */}
          <div className="rounded-md border border-dashed border-rule bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ink" />
                Analyst Forecast (Qualitative)
              </span>
              <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold text-muted uppercase">
                No % Table
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted">
              <strong className="text-ink">Fitch Solutions</strong> projected a{" "}
              <strong className="text-ink">Bola Tinubu (APC)</strong> win due to a split opposition and warned against
              online-poll urban bias. <strong className="text-ink">Afrobarometer</strong> does not publish candidate
              vote-intention polls by policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
