"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_CONFIG } from "@/config/site";
import { Countdown } from "./Countdown";

const TABS = [
  { href: "/", label: "Overview", kicker: "Home" },
  { href: "/2023", label: "2023: Predictions vs. Reality", kicker: "Accuracy audit" },
  { href: "/2027", label: "2027 Live Tracker", kicker: "Live", live: true },
  { href: "/simulator", label: "Interactive Simulator", kicker: "Fun zone" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const titleWords = SITE_CONFIG.title.split(" ");
  const lastWord = titleWords.pop() ?? "";
  const leadingWords = titleWords.join(" ");

  return (
    <header>
      {/* Flag stripe */}
      <div className="flex h-1.5">
        <span className="flex-1 bg-naija" />
        <span className="flex-1 bg-white" />
        <span className="flex-1 bg-naija" />
      </div>

      <div className="border-b border-rule">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <p className="kicker">Nigeria · Presidential Elections · 2023 → 2027</p>
          <Countdown />
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <Link href="/" className="group">
          <h1 className="font-serif text-[34px] leading-none font-bold tracking-tight sm:text-5xl">
            {leadingWords ? `${leadingWords} ` : ""}
            <span className="relative inline-block">
              {lastWord}
              <span className="absolute -bottom-1 left-0 h-1 w-full origin-left scale-x-0 bg-naija transition-transform duration-300 group-hover:scale-x-100" />
            </span>
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-[15px]">{SITE_CONFIG.subtitle}</p>
        </Link>
        <div className="flex items-center gap-2 text-xs font-medium text-muted">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-naija" />
          </span>
          2023 INEC Verified · 2027 Tracker Live
        </div>
      </div>

      <nav className="sticky top-0 z-40 border-y-2 border-ink bg-paper/90 backdrop-blur-md" aria-label="Primary">
        <ul className="scrollbar-none mx-auto flex max-w-7xl overflow-x-auto px-2 sm:px-4">
          {TABS.map((tab) => {
            const active = isActive(tab.href);
            return (
              <li key={tab.href} className="shrink-0">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex flex-col px-3 py-2.5 transition-colors sm:px-4 ${
                    active ? "text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase">
                    {"live" in tab && tab.live && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-600" />
                      </span>
                    )}
                    {tab.kicker}
                  </span>
                  <span className="text-sm font-bold whitespace-nowrap">{tab.label}</span>
                  <span
                    className={`absolute inset-x-2 bottom-0 h-[3px] origin-left rounded-t transition-transform duration-300 sm:inset-x-3 ${
                      active ? "scale-x-100 bg-naija" : "scale-x-0 bg-ink group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
