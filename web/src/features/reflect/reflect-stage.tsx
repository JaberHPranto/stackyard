"use client";

import { type FormEvent, Fragment, useState } from "react";
import { PanelTitle } from "@/components/panel-title";
import { PixelButton, PixelLink } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import { Sprite } from "@/components/sprite";
import { StageMain } from "@/components/stage-layout";
import { askChip, useCoachConnected } from "@/features/coach/use-coach";
import type { Lesson, Sources, Task } from "@/features/lab/schema";
import { stageHref } from "@/features/lab/stages";
import { starsFor, type UnitProgress } from "@/features/progress/progress";
import { Stars } from "@/features/progress/stars";
import {
  useProgress,
  useProgressReady,
  useUnitProgress,
} from "@/features/progress/store";
import { GoDeeper } from "./go-deeper";
import { Recap } from "./recap";

type Props = {
  unit: string;
  unitNumber: number;
  reflection: Task["reflection"];
  sources: Sources;
  recap: Lesson["recap"];
};

const QUALITIES = [
  ["The reason.", "What does this choice make possible?"],
  ["The cost.", "What got slower or more complex?"],
  ["The limit.", "When would you choose differently?"],
];

export function ReflectStage({
  unit,
  unitNumber,
  reflection,
  sources,
  recap,
}: Props) {
  const ready = useProgressReady();
  const progress = useUnitProgress(unit);
  const update = useProgress((state) => state.update);
  const [text, setText] = useState("");
  const { questions } = reflection;
  const answers = progress.reflection;
  const connected = useCoachConnected();
  // The answer Chip is reading, or the one he couldn't reply to.
  const [asking, setAsking] = useState<number | null>(null);
  const [problem, setProblem] = useState<{ at: number; text: string } | null>(
    null,
  );
  const done = answers.length >= questions.length && asking === null;

  async function ask(at: number, upTo: string[]) {
    setAsking(at);
    setProblem(null);
    const result = await askChip({
      unit,
      answers: upTo,
      solved: starsFor(progress).solved,
      draft: progress.draft,
    });
    setAsking(null);
    if ("problem" in result) {
      setProblem({ at, text: result.problem });
      return;
    }
    const saved = useProgress.getState().units[unit]?.replies ?? [];
    update(unit, {
      replies: questions.map((_, index) =>
        index === at ? result.reply : (saved[index] ?? null),
      ),
    });
  }

  function send(event: FormEvent) {
    event.preventDefault();
    const answer = text.trim();
    if (!answer) return;
    const next = [...answers, answer];
    update(unit, {
      reflection: next,
      explained: next.length >= questions.length,
    });
    setText("");
    if (connected) ask(next.length - 1, next);
  }

  return (
    <StageMain>
      <div className="flex flex-wrap items-start gap-x-16 gap-y-11">
        <div className="flex min-w-0 flex-[1.6_1_560px] flex-col gap-[26px] max-sm:flex-[1_1_100%]">
          <h1 className="text-balance font-pixel text-[52px] leading-[52px]">
            Explain it to Chip
          </h1>
          <div aria-live="polite" className="flex flex-col gap-[26px]">
            {questions
              .slice(0, asking === null ? answers.length + 1 : answers.length)
              .map((question, index) => (
                <Fragment key={question}>
                  <ChipLine text={question} />
                  {answers[index] && (
                    <p className="ml-[52px] whitespace-pre-wrap bg-raised px-5 pt-3.5 pb-4 text-base leading-[25px] sm:ml-[106px]">
                      {answers[index]}
                    </p>
                  )}
                  {answers[index] && (
                    <Reply
                      text={progress.replies[index] ?? null}
                      asking={asking === index}
                      problem={problem?.at === index ? problem.text : null}
                      onAsk={
                        connected && asking === null
                          ? () => ask(index, answers.slice(0, index + 1))
                          : undefined
                      }
                    />
                  )}
                </Fragment>
              ))}
            {done && <ChipLine text={reflection.closing} />}
          </div>
          {ready && answers.length < questions.length && asking === null && (
            <form onSubmit={send}>
              <label htmlFor="reflection" className="sr-only">
                Your answer to Chip
              </label>
              <textarea
                id="reflection"
                rows={4}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="One or two sentences is enough"
                className="block w-full resize-y border-4 border-line bg-panel px-4 py-3.5 text-base leading-[25px] outline-offset-0 placeholder:text-[#a0b8b9]"
              />
              <PixelButton
                type="submit"
                tone="pass"
                disabled={!text.trim()}
                className="mt-5 ml-1"
              >
                Send to Chip
              </PixelButton>
            </form>
          )}
        </div>

        <aside className="min-w-0 flex-[1_1_360px] pt-2 max-sm:flex-[1_1_100%]">
          {done ? (
            <Finish
              unit={unit}
              unitNumber={unitNumber}
              progress={progress}
              next={reflection.next}
            />
          ) : (
            <section>
              <PanelTitle>A good explanation has</PanelTitle>
              <ul className="mt-3 text-base text-soft leading-[25px]">
                {QUALITIES.map(([name, question]) => (
                  <li
                    key={name}
                    className="border-white/10 border-b py-3 last:border-b-0"
                  >
                    <strong className="text-chalk">{name}</strong> {question}
                  </li>
                ))}
              </ul>
              <p className="mt-2.5 text-muted">
                Chip doesn't grade this. The star is for thinking it through.
              </p>
              {connected !== null && (
                <p className="mt-2.5 text-muted">
                  {connected
                    ? "Your answer and your SQL are sent to OpenRouter, so Chip can reply."
                    : "Chip isn't connected, so he won't reply to what you write. The README shows how to connect him."}
                </p>
              )}
            </section>
          )}
        </aside>
      </div>
      {done && (
        <>
          <Recap points={recap} />
          <GoDeeper sources={sources} />
        </>
      )}
    </StageMain>
  );
}

type ReplyProps = {
  text: string | null;
  asking: boolean;
  problem: string | null;
  /** Missing when Chip can't be asked right now. */
  onAsk?: () => void;
};

/** What Chip says about one answer, or a way to ask him. */
function Reply({ text, asking, problem, onAsk }: ReplyProps) {
  if (asking) {
    return (
      <p className="ml-[52px] text-muted sm:ml-[106px]">
        Chip is reading your answer…
      </p>
    );
  }
  if (text) return <ChipLine text={text} />;
  if (!problem && !onAsk) return null;
  return (
    <div className="ml-[52px] sm:ml-[106px]">
      {problem && <p className="mb-4 text-fail-text">{problem}</p>}
      {onAsk && (
        <PixelButton tone="quiet" onClick={onAsk} className="ml-1">
          {problem ? "Ask again" : "Ask Chip about this"}
        </PixelButton>
      )}
    </div>
  );
}

function ChipLine({ text }: { text: string }) {
  return (
    <div className="flex items-end gap-2 sm:gap-[18px]">
      <Sprite name="chip-head" className="sm:hidden" />
      <Sprite name="chip-head" scale={2} className="max-sm:hidden" />
      <p className="pixel-frame m-1 min-w-0 flex-1 whitespace-pre-line bg-chalk px-5 pt-3.5 pb-4 text-base text-coal leading-[25px] [--frame:var(--color-task)]">
        <RichText text={text} />
      </p>
    </div>
  );
}

type FinishProps = {
  unit: string;
  unitNumber: number;
  progress: UnitProgress;
  next: string;
};

function Finish({ unit, unitNumber, progress, next }: FinishProps) {
  const { solved } = starsFor(progress);
  return (
    <section className="pixel-frame m-1 bg-chalk px-6 pt-[22px] pb-[26px] text-coal [--frame:var(--color-pass)]">
      <Sprite
        name="chip-win"
        scale={3}
        alt="Chip the beaver, holding a star"
        className="mb-3.5 -ml-1.5"
      />
      <h2 className="font-pixel text-[38px] leading-[38px]">
        {solved ? `Unit ${unitNumber} complete` : "Explained"}
      </h2>
      <Stars progress={progress} className="mt-3.5 mb-3 flex gap-2" />
      <p className="mb-5 text-base leading-[25px]">
        {solved ? next : "That's one star. Pass the checks to earn the rest."}
      </p>
      <div className="flex flex-wrap gap-5 px-1">
        {!solved && (
          <PixelLink href={stageHref(unit, "task")}>Go to the task</PixelLink>
        )}
        <PixelLink tone={solved ? "pass" : "quiet"} href="/">
          Back to the map
        </PixelLink>
      </div>
    </section>
  );
}
