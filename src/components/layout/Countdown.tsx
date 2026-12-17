"use client";

import { useEffect, useState } from "react";
import { SITE_CONFIG } from "@/config/site";
import { Tooltip } from "@/components/ui/Tooltip";

export function Countdown({ prominent = false }: { prominent?: boolean }) {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const tick = () =>
      setDays(Math.max(0, Math.ceil((Date.parse(SITE_CONFIG.election2027Date) - Date.now()) / 86_400_000)));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  if (prominent) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border-2 border-ink bg-ink px-5 py-3.5 text-white">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-naija px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            Countdown
          </span>
          <p className="font-serif text-base font-bold sm:text-lg">
            {SITE_CONFIG.election2027Label} Presidential Election
          </p>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="num font-serif text-3xl leading-none font-bold text-emerald-300">
            {days ?? "—"}
          </span>
          <span className="text-xs font-semibold tracking-wider text-white/80 uppercase">days to go</span>
        </div>
      </div>
    );
  }

  return (
    <Tooltip content={`Target date: ${SITE_CONFIG.election2027Label} Presidential Election`} side="bottom">
      <span className="inline-flex cursor-help items-center gap-1.5 text-xs font-semibold">
        <span className="num rounded bg-ink px-1.5 py-0.5 text-white">{days ?? "—"}</span>
        <span className="text-muted">days to {SITE_CONFIG.election2027Label}</span>
      </span>
    </Tooltip>
  );
}
