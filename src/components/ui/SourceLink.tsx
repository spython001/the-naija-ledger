"use client";

import type { MouseEvent } from "react";

function isExternalHttpUrl(raw?: string): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  return /^https?:\/\/[^/\s]+/i.test(trimmed);
}

/**
 * Interactive pollster source link.
 * Inside a parent `.group` poll card, hovering the card highlights the title
 * with an underline and reveals a subtle ↗ external-link icon.
 * Strictly requires an external http(s) URL so no card link can ever fall back to `/`.
 */
export function SourceLink({
  href,
  children,
  className = "",
  stopPropagation = false,
}: {
  href?: string;
  children: React.ReactNode;
  className?: string;
  stopPropagation?: boolean;
}) {
  if (!isExternalHttpUrl(href)) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-bold text-ink/85 ${className}`}
        title="Source report URL pending"
      >
        {children}
      </span>
    );
  }

  const cleanHref = href.trim();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (stopPropagation) e.stopPropagation();
  };

  return (
    <a
      href={cleanHref}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`inline-flex items-center gap-1 font-bold text-ink decoration-naija decoration-2 underline-offset-4 transition-colors group-hover:text-naija group-hover:underline hover:text-naija hover:underline focus-visible:text-naija focus-visible:underline focus-visible:outline-none ${className}`}
      title={`Open original source: ${cleanHref}`}
    >
      <span>{children}</span>
      <span
        aria-hidden
        className="inline-block text-xs text-muted opacity-55 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-naija group-hover:opacity-100"
      >
        ↗
      </span>
    </a>
  );
}
