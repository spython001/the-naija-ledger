import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t-2 border-ink bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-serif text-xl font-bold">{SITE_CONFIG.title}</p>
          <p className="mt-2 text-muted">
            An independent aggregator auditing Nigerian presidential polling against INEC certified results.
          </p>
        </div>
        <div>
          <p className="kicker mb-2">Methodology</p>
          <ul className="space-y-1.5 text-muted">
            <li>2023 poll shares are normalised across the four leading candidates and graded A+ to F.</li>
            <li>Accuracy = mean absolute error (pts) vs. INEC certified result.</li>
            <li>2027 average weights polls by recency (30-day half-life) and √sample size.</li>
          </ul>
        </div>
        <div>
          <p className="kicker mb-2">Data status</p>
          <p className="text-muted">
            2023 national and state figures reflect INEC&apos;s certified declaration alongside verified pre-election
            polls. 2027 polling averages update automatically as new surveys release.
          </p>
          <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
            <Link href="/2023" className="underline decoration-naija decoration-2 underline-offset-4 hover:text-naija">
              2023 audit
            </Link>
            <Link href="/2027" className="underline decoration-naija decoration-2 underline-offset-4 hover:text-naija">
              2027 tracker
            </Link>
            <Link href="/simulator" className="underline decoration-naija decoration-2 underline-offset-4 hover:text-naija">
              Simulator
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
