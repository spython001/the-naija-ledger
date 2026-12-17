"use client";

import { useEffect, useRef, useState } from "react";

export function AnimatedBar({
  value,
  max = 100,
  color = "#141414",
  height = 8,
  delay = 0,
  duration = 1100,
  label,
  track = "var(--color-track)",
  className = "",
  marker,
}: {
  value: number;
  max?: number;
  color?: string;
  height?: number;
  delay?: number;
  duration?: number;
  label?: string;
  track?: string;
  className?: string;
  /** Optional reference marker (e.g. actual result) on the same scale */
  marker?: { value: number; label?: string };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const markerPct = marker ? Math.max(0, Math.min(100, (marker.value / max) * 100)) : null;

  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value * 10) / 10}
      className={`group/bar relative w-full rounded-full ${className}`}
      style={{ height, background: track }}
    >
      <div
        className="relative h-full overflow-hidden rounded-full transition-[width] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover/bar:brightness-110"
        style={{
          width: visible ? `${pct}%` : "0%",
          background: color,
          transitionDuration: `${duration}ms`,
          transitionDelay: `${delay}ms`,
        }}
      >
        <span className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover/bar:translate-x-full" />
      </div>
      {markerPct != null && (
        <span
          className="absolute -top-1 -bottom-1 w-0.5 rounded bg-ink"
          style={{ left: `calc(${markerPct}% - 1px)` }}
          title={marker?.label}
        />
      )}
    </div>
  );
}
