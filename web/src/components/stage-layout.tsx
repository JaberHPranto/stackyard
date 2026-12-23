"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef } from "react";
import { type StageId, stageHref, stagesFor } from "@/features/lab/stages";
import { useProgress } from "@/features/progress/store";
import { cn } from "@/lib/cn";
import { Sprite } from "./sprite";

const TONES = {
  learn: { bar: "bg-learn", text: "text-learn" },
  task: { bar: "bg-task", text: "text-task" },
  pass: { bar: "bg-pass", text: "text-pass" },
};

type Props = {
  unit: { slug: string; number: number; review: boolean };
  unitCount: number;
  stage: StageId;
  children: ReactNode;
};

export function StageLayout({ unit, unitCount, stage, children }: Props) {
  const visit = useProgress((state) => state.visit);
  const currentStep = useRef<HTMLLIElement>(null);
  const stages = stagesFor(unit);
  const current = stages.findIndex((s) => s.id === stage);

  useEffect(() => visit(unit.slug, stage), [visit, unit.slug, stage]);

  // The bar scrolls sideways on a phone, so bring Chip into view.
  useEffect(() => {
    const step = currentStep.current;
    const bar = step?.closest("nav");
    if (step && bar) {
      bar.scrollLeft =
        step.offsetLeft - (bar.clientWidth - step.clientWidth) / 2;
    }
  }, []);

  return (
    <>
      <header className="flex flex-wrap items-end gap-x-9 gap-y-3 bg-ink px-5 pt-4 pb-3.5 sm:px-8">
        <Link
          href="/"
          className="flex min-h-11 items-center font-pixel text-2xl"
        >
          &lt; Map
        </Link>
        <nav
          aria-label="Unit stages"
          className="relative order-1 min-w-0 flex-[1_1_100%] overflow-x-auto overflow-y-hidden md:order-none md:flex-[1_1_560px]"
        >
          <ol className="flex min-w-[660px] gap-1.5 pt-[50px] font-pixel text-[22px] leading-[22px]">
            {stages.map((step, index) => {
              const tone = TONES[step.tone];
              const isCurrent = index === current;
              return (
                <li
                  key={step.id}
                  ref={isCurrent ? currentStep : undefined}
                  className={cn(
                    "relative flex-1 text-center",
                    isCurrent ? tone.text : "text-muted",
                  )}
                >
                  {isCurrent && (
                    <Sprite
                      name="chip-head"
                      className="absolute bottom-[34px] left-1/2 -ml-[22px]"
                    />
                  )}
                  <Link
                    href={stageHref(unit.slug, step.id)}
                    aria-current={isCurrent ? "step" : undefined}
                    className="block outline-offset-[-4px]"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mb-1 block h-3.5 border-black/28 border-b-4",
                        index <= current ? tone.bar : "bg-raised",
                      )}
                    />
                    {step.label}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
        <span className="ml-auto font-pixel text-2xl text-soft leading-[44px]">
          Unit {unit.number} of {unitCount}
        </span>
      </header>
      <p className="bg-[#163039] px-5 py-2 text-center text-soft sm:px-8">
        <span className="font-pixel text-chalk text-xl">
          Step {current + 1} of {stages.length}
        </span>
        <span className="ml-3">{stages[current]?.purpose}</span>
      </p>
      {children}
    </>
  );
}

export function StageMain({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-[1296px] flex-col gap-11 px-6 pt-12 pb-10 sm:px-8">
      {children}
    </main>
  );
}

/** Back on the left, forward on the right. */
export function StageFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-5 px-1">
      {children}
    </div>
  );
}
