"use client";

import { useState } from "react";
import { ChipSays, SpeechTitle } from "@/components/chip-says";
import { ChoiceButton } from "@/components/choice-button";
import { DataTable } from "@/components/data-table";
import { PanelTitle } from "@/components/panel-title";
import { PixelLink } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import { StageFooter, StageMain } from "@/components/stage-layout";
import type { Lesson } from "@/features/lab/schema";
import { stageHref } from "@/features/lab/stages";
import { cn } from "@/lib/cn";
import { Goals } from "./goals";

type Props = {
  unit: string;
  goals: Lesson["goals"];
  problem: Lesson["problem"];
};

export function ProblemStage({ unit, goals, problem }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const fix = picked === null ? undefined : problem.fixes[picked];
  const table = fix ?? problem.table;

  return (
    <StageMain>
      <Goals goals={goals} />
      <div className="flex flex-wrap items-end gap-x-16 gap-y-9">
        <ChipSays pose="worry" className="flex-[1_1_460px]">
          <SpeechTitle>{problem.title}</SpeechTitle>
          <p className="mt-2 text-base leading-[25px]">
            <RichText text={problem.body} />
          </p>
        </ChipSays>
        <DataTable
          name={fix?.name ?? problem.table.name}
          columns={table.columns}
          rows={table.rows}
          className="flex-[1_1_520px]"
        />
      </div>

      <div className="flex flex-wrap gap-x-16 gap-y-9">
        <section
          aria-label="Possible fixes"
          className="min-w-0 flex-[1_1_460px]"
        >
          <PanelTitle>{problem.question}</PanelTitle>
          <div className="mt-5 flex flex-col gap-[18px] px-1">
            {problem.fixes.map((option, index) => (
              <ChoiceButton
                key={option.label}
                state={picked === index ? "picked" : "idle"}
                onClick={() => setPicked(index)}
              >
                {option.label}
              </ChoiceButton>
            ))}
          </div>
        </section>
        <section
          aria-live="polite"
          aria-label="What breaks"
          className={cn(
            "pixel-frame m-1 min-h-[210px] min-w-0 flex-[1_1_520px] px-6 pt-5 pb-6",
            fix
              ? "bg-fail [--frame:var(--color-boss)]"
              : "bg-panel [--frame:var(--color-line)]",
          )}
        >
          <PanelTitle>{fix?.headline ?? problem.prompt.headline}</PanelTitle>
          {(fix?.breaks ?? [problem.prompt.body]).map((text) => (
            <p
              key={text}
              className="mt-3 max-w-[520px] text-base leading-[25px]"
            >
              <RichText text={text} />
            </p>
          ))}
        </section>
      </div>

      <StageFooter>
        <span />
        <PixelLink href={stageHref(unit, "concept")}>
          See a better way
        </PixelLink>
      </StageFooter>
    </StageMain>
  );
}
