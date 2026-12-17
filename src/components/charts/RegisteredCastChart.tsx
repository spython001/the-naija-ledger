"use client";

import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from "recharts";
import type { StateResult2023 } from "@/data/states2023";
import { fmtCompact, fmtInt } from "@/lib/format";
import { ChartFrame, axisTick, tooltipStyle } from "./ChartFrame";

export function RegisteredCastChart({ states }: { states: StateResult2023[] }) {
  const data = [...states]
    .sort((a, b) => b.registered - a.registered)
    .map((s) => ({ state: s.state, registered: s.registered, cast: s.cast }));
  const height = Math.max(180, data.length * 26 + 60);

  return (
    <ChartFrame height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barGap={-14} barSize={14}>
        <CartesianGrid horizontal={false} stroke="#e3ded3" />
        <XAxis type="number" tickFormatter={(v) => fmtCompact(Number(v))} tick={axisTick} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="state" width={84} tick={{ ...axisTick, fill: "#141414" }} axisLine={false} tickLine={false} />
        <Tooltip {...tooltipStyle} formatter={(v, n) => [fmtInt(Number(v)), String(n)]} />
        <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} verticalAlign="top" height={28} />
        <Bar dataKey="registered" name="Registered" fill="#e3ded3" radius={[0, 3, 3, 0]} animationDuration={800} />
        <Bar dataKey="cast" name="Votes cast" fill="#008751" radius={[0, 3, 3, 0]} animationDuration={1100} />
      </BarChart>
    </ChartFrame>
  );
}
