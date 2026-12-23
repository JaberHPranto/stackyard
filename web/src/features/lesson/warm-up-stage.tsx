"use client";

import { useState } from "react";
import { ChipSays } from "@/components/chip-says";
import { ChoiceButton } from "@/components/choice-button";
import { PixelButton, PixelLink } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import { Sprite } from "@/components/sprite";
import { SqlText } from "@/components/sql-text";
import { StageFooter, StageMain } from "@/components/stage-layout";
import type { Lesson } from "@/features/lab/schema";
import { stageHref } from "@/features/lab/stages";
import { useProgress, useUnitProgress } from "@/features/progress/store";
import { cn } from "@/lib/cn";

type Props = { unit: string; warmUp: Lesson["warmUp"] };

export function WarmUpStage({ unit, warmUp }: Props) {
  const total = warmUp.questions.length;
  const answered = Math.min(useUnitProgress(unit).warmUpAnswered, total);
  const update = useProgress((state) => state.update);
  const [picked, setPicked] = useState<number | null>(null);

  // A right answer counts straight away but stays on screen until "Next question".
  const [reading, setReading] = useState(false);
  const finished = answered === total && !reading;
  const index = finished || reading ? answered - 1 : answered;
  const question = warmUp.questions[index];
  if (!question) return null;

  const choice = finished
    ? question.options.findIndex((option) => option.correct)
    : picked;
  const option = choice === null ? undefined : question.options[choice];

  function pick(next: number) {
    if (option?.correct) return;
    setPicked(next);
    if (question?.options[next]?.correct) {
      setReading(true);
      update(unit, { warmUpAnswered: answered + 1 });
    }
  }

  function nextQuestion() {
    setReading(false);
    setPicked(null);
  }

  function startOver() {
    nextQuestion();
    update(unit, { warmUpAnswered: 0 });
  }

  return (
    <StageMain>
      <div className="flex flex-wrap items-start gap-x-16 gap-y-11">
        <div className="flex min-w-0 flex-[1.35_1_560px] flex-col gap-8 max-sm:flex-[1_1_100%]">
          <ChipSays pose={option?.correct ? "win" : "think"}>
            <div
              role="img"
              aria-label={`${answered} of ${total} answered`}
              className="mb-2.5 flex flex-wrap gap-2"
            >
              {warmUp.questions.map((q, i) => (
                <Sprite
                  key={q.prompt}
                  name="gem"
                  scale={2}
                  className={i < answered ? undefined : "opacity-35 grayscale"}
                />
              ))}
            </div>
            <h1 className="text-pretty font-pixel text-4xl leading-[38px]">
              {question.prompt}
            </h1>
          </ChipSays>

          <div className="flex flex-col gap-[18px] px-1">
            {question.options.map((o, i) => (
              <ChoiceButton
                key={o.label}
                state={choice !== i ? "idle" : o.correct ? "right" : "wrong"}
                onClick={() => pick(i)}
                className="min-h-14"
              >
                {o.label}
              </ChoiceButton>
            ))}
          </div>

          <div aria-live="polite" className="min-h-[90px]">
            {option && (
              <>
                <p
                  className={cn(
                    "font-pixel text-[28px] leading-[30px]",
                    option.correct ? "text-pass" : "text-fail-text",
                  )}
                >
                  {option.correct ? "That's it" : "Not quite. Try again"}
                </p>
                <p className="mt-1.5 max-w-[620px] text-base text-soft leading-[25px]">
                  <RichText text={option.why} />
                </p>
              </>
            )}
          </div>
        </div>

        {warmUp.reference && (
          <aside
            aria-label="SQL from the example"
            className="pixel-frame m-1 min-w-0 flex-[1_1_400px] bg-panel [--frame:var(--color-line)] max-sm:flex-[1_1_100%]"
          >
            <h2 className="px-[22px] pt-4 font-pixel text-[26px] leading-7">
              From the example
            </h2>
            <pre className="overflow-x-auto px-[22px] pt-3.5 pb-[22px] font-mono text-[13px] leading-[26px]">
              <SqlText sql={warmUp.reference} />
            </pre>
          </aside>
        )}
      </div>

      <StageFooter>
        {warmUp.reference ? (
          <PixelLink tone="quiet" href={stageHref(unit, "example")}>
            Back to the example
          </PixelLink>
        ) : (
          <PixelLink tone="quiet" href="/">
            Back to the map
          </PixelLink>
        )}
        <div className="flex flex-wrap gap-5">
          {finished && (
            <PixelButton tone="quiet" onClick={startOver}>
              Start over
            </PixelButton>
          )}
          {answered === total ? (
            <PixelLink href={stageHref(unit, "task")}>Start the task</PixelLink>
          ) : (
            <PixelButton onClick={nextQuestion} disabled={!reading}>
              {reading ? "Next question" : "Pick an answer to continue"}
            </PixelButton>
          )}
        </div>
      </StageFooter>
    </StageMain>
  );
}
