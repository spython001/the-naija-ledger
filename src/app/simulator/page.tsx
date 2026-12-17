import type { Metadata } from "next";
import { PollsterQuiz } from "@/components/simulator/PollsterQuiz";
import { SwingOMeter } from "@/components/simulator/SwingOMeter";
import { SectionHeading } from "@/components/ui/Section";

export const metadata: Metadata = { title: "Interactive Simulator" };

export default function SimulatorPage() {
  return (
    <div className="space-y-16">
      <header className="animate-fade-up">
        <div className="flex flex-wrap items-center gap-2">
          <p className="kicker text-naija">Fun zone · Interactive</p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-800 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-naija" />
            100.68M Verified 2027 Register
          </span>
        </div>
        <h2 className="mt-2 font-serif text-4xl leading-tight font-bold sm:text-5xl">
          Interactive Simulator
        </h2>
        <p className="mt-3 max-w-3xl text-[17px] leading-relaxed text-muted">
          Test your own 2027 coalition and turnout scenarios above 2023&apos;s 26.7% floor, then see if you can beat
          real 2023 pollsters in our slider trivia game.
        </p>
      </header>

      <section>
        <SectionHeading
          id="swing-o-meter"
          kicker="2027 Turnout and Coalition Simulator"
          title="Build your own 2027 path to Aso Rock"
          dek="Pick a preset or tweak any geopolitical zone's turnout and ticket vote share to test whether a coalition clears Nigeria's 25%-in-24-states constitutional hurdle."
        />
        <SwingOMeter />
      </section>

      <section>
        <SectionHeading
          id="quiz"
          kicker="Trivia Game"
          title="Who Missed by How Much?"
          dek="Real 2023 pollster predictions pulled from our verified dataset. Slide to guess the actual certified INEC result and see if you can beat the pollsters."
        />
        <div className="max-w-3xl">
          <PollsterQuiz />
        </div>
      </section>
    </div>
  );
}
