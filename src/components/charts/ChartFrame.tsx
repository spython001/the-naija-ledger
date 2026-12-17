"use client";

import { useEffect, useState, type ReactElement } from "react";
import { ResponsiveContainer } from "recharts";

export const tooltipStyle = {
  contentStyle: {
    background: "#141414",
    border: "none",
    borderRadius: 6,
    color: "#fff",
    fontSize: 12,
    padding: "8px 10px",
    boxShadow: "0 8px 24px -8px rgba(0,0,0,.4)",
  },
  itemStyle: { color: "#fff", padding: "1px 0" },
  labelStyle: { color: "#9ae6b4", fontWeight: 700, marginBottom: 4 },
  cursor: { fill: "rgba(20,20,20,0.05)" },
} as const;

export const axisTick = { fontSize: 11, fill: "#6b6760" };

/** Renders a Recharts chart client-side only, with a skeleton placeholder. */
export function ChartFrame({ height, children }: { height: number; children: ReactElement }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div style={{ height }} className="w-full min-w-0">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      ) : (
        <div className="h-full w-full animate-pulse rounded bg-track/60" />
      )}
    </div>
  );
}
