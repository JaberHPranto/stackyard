"use client";

import { type FormEvent, Fragment, useState } from "react";
import { PanelTitle } from "@/components/panel-title";
import { PixelButton, PixelLink } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import { Sprite } from "@/components/sprite";
import { StageMain } from "@/components/stage-layout";
import { MAX_ANSWER, MAX_ASIDES } from "@/features/coach/messages";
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

const HELP = "Can you explain the question more simply?";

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
  // What Chip is reading right now.
  const [reading, setReading] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const done = answers.length >= questions.length;

  function saveAnswer(answer: string, reply: string | null) {
    const next = [...answers, answer];
    update(unit, {
      reflection: next,
      replies: [...answers.map((_, i) => progress.replies[i] ?? null), reply],
      explained: progress.explained || next.length >= questions.length,
    });
    setText("");
    setProblem(null);
  }

  async function ask(message: string) {
    setReading(message);
    setProblem(null);
    const result = await askChip({
      unit,
      answers,
      asides: progress.asides
        .filter((aside) => aside.question === answers.length)
        .slice(-MAX_ASIDES)
        .map((aside) => ({ text: aside.text, reply: aside.reply })),
      text: message,
      solved: starsFor(progress).solved,
      draft: progress.draft,
    });
    setReading(null);
    if ("problem" in result) {
      setProblem(result.problem);
    } else if (result.answered) {
      saveAnswer(message, result.reply);
    } else {
      const aside = {
        question: answers.length,
        text: message,
        reply: result.reply,
      };
      update(unit, { asides: [...progress.asides, aside] });
      // Keeps a half-written answer when the help button was used.
      if (message === text.trim()) setText("");
    }
  }

  function send(event: FormEvent) {
    event.preventDefault();
    const message = text.trim();
    if (!message) return;
    if (connected) ask(message);
    else saveAnswer(message, null);
  }

  /** The star stays, because it was earned once. */
  function startOver() {
    update(unit, { reflection: [], replies: [], asides: [] });
  }

  return (
    <StageMain>
      <div className="flex flex-wrap items-start gap-x-16 gap-y-11">
        <div className="flex min-w-0 flex-[1.6_1_560px] flex-col gap-[26px] max-sm:flex-[1_1_100%]">
          <h1 className="text-balance font-pixel text-[52px] leading-[52px]">
            Explain it to Chip
          </h1>
          <div aria-live="polite" className="flex flex-col gap-[26px]">
            {questions.slice(0, answers.length + 1).map((question, index) => (
              <Fragment key={question}>
                <ChipLine text={question} />
                {progress.asides
                  .filter((aside) => aside.question === index)
                  .map((aside) => (
                    <Fragment key={aside.reply}>
                      <LearnerLine text={aside.text} />
                      <ChipLine text={aside.reply} />
                    </Fragment>
                  ))}
                {answers[index] && <LearnerLine text={answers[index]} />}
                {progress.replies[index] && (
                  <ChipLine text={progress.replies[index]} />
                )}
              </Fragment>
            ))}
            {done && <ChipLine text={reflection.closing} />}
            {reading && (
              <>
                <LearnerLine text={reading} />
                <p className="ml-[52px] text-muted sm:ml-[106px]">
                  Chip is reading…
                </p>
              </>
            )}
            {problem && <p className="text-fail-text">{problem}</p>}
          </div>
          {ready && !done && !reading && (
            <form onSubmit={send}>
              <label htmlFor="reflection" className="sr-only">
                Your answer to Chip
              </label>
              <textarea
                id="reflection"
                rows={4}
                maxLength={MAX_ANSWER}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={
                  connected
                    ? "Answer in a sentence or two, or ask Chip about the question"
                    : "One or two sentences is enough"
                }
                className="block w-full resize-y border-4 border-line bg-panel px-4 py-3.5 text-base leading-[25px] outline-offset-0 placeholder:text-[#a0b8b9]"
              />
              <div className="mt-5 flex flex-wrap gap-5 px-1">
                <PixelButton
                  type="submit"
                  tone="pass"
                  disabled={!text.trim() || connected === null}
                >
                  Send to Chip
                </PixelButton>
                {connected && !problem && (
                  <PixelButton tone="quiet" onClick={() => ask(HELP)}>
                    I don't get the question
                  </PixelButton>
                )}
                {problem && text.trim() && (
                  <PixelButton
                    tone="quiet"
                    onClick={() => saveAnswer(text.trim(), null)}
                  >
                    Save without a reply
                  </PixelButton>
                )}
              </div>
            </form>
          )}
          {ready && done && (
            <div className="px-1">
              <PixelButton tone="quiet" onClick={startOver}>
                Clear and answer again
              </PixelButton>
            </div>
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
                    ? "What you write and your SQL are sent to OpenRouter, so Chip can reply. Asking for help doesn't use up the question."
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

function LearnerLine({ text }: { text: string }) {
  return (
    <p className="ml-[52px] whitespace-pre-wrap bg-raised px-5 pt-3.5 pb-4 text-base leading-[25px] sm:ml-[106px]">
      {text}
    </p>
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
