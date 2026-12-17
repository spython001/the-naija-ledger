"use client";

import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from "recharts";
import { CANDIDATES, CANDIDATE_IDS, colorOf, type Shares, type Year } from "@/data/candidates";
import { ZONES, type Zone } from "@/data/zones";
import type { Ticket2027 } from "@/types/election";
import { ChartFrame, axisTick, tooltipStyle } from "./ChartFrame";

/** 100% stacked horizontal bars, one per geopolitical zone. Supports either 2023/simulator shares or configurable 2027 tickets. */
export function RegionalStackChart({
  data,
  tickets,
  year = 2027,
}: {
  data: Record<Zone, Shares> | Record<Zone, Record<string, number>>;
  tickets?: Ticket2027[];
  year?: Year;
}) {
  const rows = ZONES.map((z) => ({ zone: z, ...data[z] }));
  const series = tickets
    ? tickets.map((t) => ({ key: t.id, name: `${t.shortLabel} (${t.partyCode})`, color: t.color }))
    : CANDIDATE_IDS.map((id) => ({ key: id, name: CANDIDATES[id].short, color: colorOf(id, year) }));

  return (
    <ChartFrame height={300}>
      <BarChart data={rows} layout="vertical" stackOffset="expand" margin={{ top: 0, right: 12, left: 8, bottom: 0 }} barSize={22}>
        <CartesianGrid horizontal={false} stroke="#e3ded3" />
        <XAxis type="number" tickFormatter={(v) => `${Math.round(Number(v) * 100)}%`} tick={axisTick} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="zone" width={96} tick={{ ...axisTick, fill: "#141414", fontWeight: 600 }} axisLine={false} tickLine={false} />
        <Tooltip {...tooltipStyle} formatter={(v, n) => [`${Number(v).toFixed(1)}%`, String(n)]} />
        <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} verticalAlign="top" height={28} />
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.name}
            stackId="z"
            fill={s.color}
            animationDuration={900}
            animationBegin={i * 100}
          />
        ))}
      </BarChart>
    </ChartFrame>
  );
}
