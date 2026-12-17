"use client";

import { useMemo } from "react";
import { CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis } from "recharts";
import { useElection2027 } from "@/components/Election2027Provider";
import { trendSeries2027 } from "@/lib/election2027";
import { fmtMonth } from "@/lib/format";
import { ChartFrame, axisTick, tooltipStyle } from "./ChartFrame";

export function TrendChart2027({ height = 340, showPolls = true }: { height?: number; showPolls?: boolean }) {
  const { data } = useElection2027();
  const series = useMemo(() => trendSeries2027(data), [data]);

  return (
    <ChartFrame height={height}>
      <ComposedChart data={series} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e3ded3" />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={["dataMin - 864000000", "dataMax + 864000000"]}
          tickFormatter={(t) => fmtMonth(Number(t))}
          tick={axisTick}
          axisLine={{ stroke: "#141414" }}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="%" domain={[0, 55]} />
        <Tooltip
          {...tooltipStyle}
          cursor={{ stroke: "#141414", strokeDasharray: "3 3" }}
          labelFormatter={(t) => `Average as of ${new Date(Number(t)).toUTCString().slice(5, 16)}`}
          formatter={(v, name) => [`${Number(v).toFixed(1)}%`, String(name)]}
        />
        <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        {showPolls &&
          data.tickets.map((ticket) => (
            <Line
              key={`${ticket.id}_poll`}
              dataKey={`${ticket.id}_poll`}
              name={`${ticket.shortLabel} (poll)`}
              stroke="transparent"
              dot={{ r: 3.5, fill: ticket.color, fillOpacity: 0.3, stroke: "none" }}
              activeDot={false}
              legendType="none"
              isAnimationActive={false}
            />
          ))}
        {data.tickets.map((ticket) => (
          <Line
            key={ticket.id}
            type="monotone"
            dataKey={ticket.id}
            name={`${ticket.shortLabel} (${ticket.partyCode})`}
            stroke={ticket.color}
            strokeWidth={2.75}
            dot={series.length <= 2 ? { r: 5, fill: ticket.color, strokeWidth: 2, stroke: "#fff" } : false}
            activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            animationDuration={1200}
          />
        ))}
      </ComposedChart>
    </ChartFrame>
  );
}
