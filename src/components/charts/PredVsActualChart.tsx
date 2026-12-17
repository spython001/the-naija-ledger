"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFrame, axisTick, tooltipStyle } from "./ChartFrame";

export interface PvaSeries {
  key: string;
  name: string;
  color: string;
}

export interface PvaRow {
  candidate: string;
  actualColor: string;
  [key: string]: string | number;
}

/** Grouped bars: INEC actual (party colour) vs. one or more pollster predictions. */
export function PredVsActualChart({
  data,
  series,
  height = 320,
}: {
  data: PvaRow[];
  series: PvaSeries[];
  height?: number;
}) {
  return (
    <ChartFrame height={height}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }} barCategoryGap="18%">
        <CartesianGrid vertical={false} stroke="#e3ded3" />
        <XAxis dataKey="candidate" tick={{ ...axisTick, fontWeight: 700, fill: "#141414" }} axisLine={{ stroke: "#141414" }} tickLine={false} />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="%" domain={[0, "auto"]} />
        <Tooltip {...tooltipStyle} formatter={(v) => `${Number(v).toFixed(1)}%`} />
        <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        <Bar dataKey="actual" name="INEC actual" radius={[3, 3, 0, 0]} fill="#141414" animationDuration={900}>
          {data.map((d) => (
            <Cell key={d.candidate} fill={d.actualColor} />
          ))}
        </Bar>
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.name}
            fill={s.color}
            radius={[3, 3, 0, 0]}
            animationDuration={900}
            animationBegin={120 * (i + 1)}
          />
        ))}
      </BarChart>
    </ChartFrame>
  );
}
