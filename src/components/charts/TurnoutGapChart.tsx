"use client";

import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFrame, axisTick } from "@/components/charts/ChartFrame";
import { fmtCompact, fmtInt, fmtPct } from "@/lib/format";

export interface TurnoutGapRow {
  label: string;
  registered: number;
  cast: number;
  uncastMargin: number;
  turnoutPct: number;
}

export function TurnoutGapChart({
  rows,
  title,
}: {
  rows: TurnoutGapRow[];
  title: string;
}) {
  const sorted = [...rows].sort((a, b) => b.registered - a.registered);
  const height = Math.max(240, sorted.length * 28 + 64);

  const renderTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: readonly { payload?: TurnoutGapRow }[];
  }) => {
    const d = payload?.[0]?.payload;
    if (!active || !d) return null;
    return (
      <div className="rounded-md bg-ink px-3.5 py-2.5 text-xs text-white shadow-xl">
        <p className="font-serif text-sm font-bold text-emerald-300">{d.label}</p>
        <div className="num mt-1.5 space-y-1">
          <div className="flex justify-between gap-6">
            <span className="text-white/75">Registered Voters</span>
            <strong className="text-white">{fmtInt(d.registered)}</strong>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-emerald-300">Votes Cast</span>
            <strong className="text-white">{fmtInt(d.cast)}</strong>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-red-300">Uncast Margin</span>
            <strong className="text-white">{fmtInt(d.uncastMargin)}</strong>
          </div>
          <div className="flex justify-between gap-6 border-t border-white/15 pt-1">
            <span className="text-white/75">Turnout %</span>
            <strong className="text-emerald-300">{fmtPct(d.turnoutPct, 2)}</strong>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="card p-5">
      <p className="kicker text-naija">Voter Turnout Gap</p>
      <h3 className="mt-0.5 font-serif text-xl font-bold">{title}</h3>
      <p className="mt-1 mb-3 text-xs text-muted">
        Stacked total = Registered Voters (<span className="font-semibold text-naija">Votes Cast</span> +{" "}
        <span className="font-semibold text-red-700">Uncast Margin</span>). Hover any bar for exact INEC counts.
      </p>
      <div className="min-w-0">
        <ChartFrame height={height}>
          <BarChart data={sorted} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 4 }} barSize={16}>
            <CartesianGrid horizontal={false} stroke="#e3ded3" />
            <XAxis
              type="number"
              tickFormatter={(v) => fmtCompact(Number(v))}
              tick={axisTick}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={96}
              tick={{ ...axisTick, fill: "#141414", fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={renderTooltip} cursor={{ fill: "rgba(20,20,20,0.04)" }} />
            <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} verticalAlign="top" height={28} />
            <Bar dataKey="cast" name="Votes Cast" stackId="reg" fill="#008751" animationDuration={850} />
            <Bar
              dataKey="uncastMargin"
              name="Uncast Margin"
              stackId="reg"
              fill="#e3ded3"
              radius={[0, 3, 3, 0]}
              animationDuration={950}
            />
          </BarChart>
        </ChartFrame>
      </div>
    </div>
  );
}
