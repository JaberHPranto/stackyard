"use client";

import { useState } from "react";
import { ChoiceButton } from "@/components/choice-button";
import { DataTable } from "@/components/data-table";
import { PanelTitle } from "@/components/panel-title";
import { PixelButton } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import type { Concept } from "@/features/lab/schema";
import { cn } from "@/lib/cn";

type Props = { concept: Extract<Concept, { kind: "walkthrough" }> };

export function Walkthrough({ concept }: Props) {
  const [picked, setPicked] = useState(0);
  const [at, setAt] = useState(0);
  const scenario = concept.scenarios[picked];
  const step = scenario?.steps[at];
  if (!scenario || !step) return null;
  const finished = at === scenario.steps.length - 1;

  function pick(index: number) {
    setPicked(index);
    setAt(0);
  }

  return (
    <div className="flex flex-wrap items-start gap-x-16 gap-y-9">
      <section
        aria-label={concept.question}
        className="min-w-0 flex-[1.2_1_480px] max-sm:flex-[1_1_100%]"
      >
        <PanelTitle>{concept.question}</PanelTitle>
        <p className="mt-1.5 mb-[18px] text-base text-soft">
          <RichText text={concept.help} />
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-[18px] px-1">
          {concept.scenarios.map((option, index) => (
            <ChoiceButton
              key={option.label}
              state={index === picked ? "picked" : "idle"}
              onClick={() => pick(index)}
            >
              {option.label}
            </ChoiceButton>
          ))}
        </div>
        <ol aria-live="polite" className="mt-7 text-base leading-[25px]">
          {scenario.steps.slice(0, at + 1).map((s, index) => (
            <li
              key={`${s.actor}: ${s.text}`}
              className={cn(
                "flex gap-3 border-white/10 border-t py-2.5",
                index < at && "text-muted",
              )}
            >
              <span className="w-5 flex-none font-pixel text-learn text-xl">
                {index + 1}
              </span>
              <span>
                {s.actor && <strong>{s.actor}: </strong>}
                <RichText text={s.text} />
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-4 px-1">
          {finished ? (
            <PixelButton tone="quiet" onClick={() => setAt(0)}>
              Watch again
            </PixelButton>
          ) : (
            <PixelButton onClick={() => setAt(at + 1)}>Next step</PixelButton>
          )}
        </div>
      </section>

      <section
        aria-label="The table after this step"
        className="flex min-w-0 flex-[1_1_360px] flex-col gap-5 px-1 max-sm:flex-[1_1_100%]"
      >
        <DataTable {...step.table} highlight />
        {finished && (
          <p
            className={cn(
              "text-base leading-[25px]",
              scenario.ending.good ? "text-pass" : "text-fail-text",
            )}
          >
            <RichText text={scenario.ending.text} />
          </p>
        )}
        <p className="text-soft">
          <RichText text={concept.takeaway} />
        </p>
      </section>
    </div>
  );
}
