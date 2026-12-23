"use client";

import { useState } from "react";
import { ChipSays, SpeechTitle } from "@/components/chip-says";
import { ChoiceButton } from "@/components/choice-button";
import { DataTable } from "@/components/data-table";
import { LazySqlEditor } from "@/components/lazy-sql-editor";
import { PanelTitle } from "@/components/panel-title";
import { PixelButton, PixelLink } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import { SqlText } from "@/components/sql-text";
import { StageFooter, StageMain } from "@/components/stage-layout";
import type { Lesson } from "@/features/lab/schema";
import { stageHref } from "@/features/lab/stages";
import { cn } from "@/lib/cn";
import { checkSetup, runTry, type TryResult } from "./example-db";

type Example = Lesson["example"];
type Props = { unit: string; example: Example; sql: string };

type SetupFailure = Extract<TryResult, { status: "setup_failed" }>;

/** `by` says which button was pressed, so its result can show up beside it. */
type Output =
  | { kind: "idle" }
  | { kind: "running" | "engine_failed"; by: "run" | "try" }
  | { kind: "checked"; by: "run"; failure: SetupFailure | null }
  | { kind: "tried"; by: "try"; index: number; result: TryResult };

const plain = (values: string[]) =>
  values.map((value) => ({ value, wrong: false }));

export function ExampleStage({ unit, example, sql }: Props) {
  const [schema, setSchema] = useState(sql);
  const [openReason, setOpenReason] = useState<number | null>(3);
  const [output, setOutput] = useState<Output>({ kind: "idle" });
  const setup = { schema, seed: example.seed };
  const running = output.kind === "running";

  async function start(by: "run" | "try", work: () => Promise<Output>) {
    if (running) return;
    setOutput({ kind: "running", by });
    try {
      setOutput(await work());
    } catch {
      setOutput({ kind: "engine_failed", by });
    }
  }

  const createTables = () =>
    start("run", async () => ({
      kind: "checked",
      by: "run",
      failure: await checkSetup(setup),
    }));

  const attempt = (index: number) =>
    start("try", async () => {
      const chosen = example.tries[index];
      if (!chosen) return { kind: "idle" };
      const result = await runTry(setup, chosen);
      return { kind: "tried", by: "try", index, result };
    });

  function edit(next: string) {
    setSchema(next);
    // Old results describe the old tables.
    if (!running) setOutput({ kind: "idle" });
  }

  return (
    <StageMain>
      <div className="flex flex-wrap items-end gap-x-16 gap-y-9">
        <ChipSays pose="teach" className="flex-[1_1_460px]">
          <SpeechTitle>{example.title}</SpeechTitle>
          <p className="mt-2 text-base leading-[25px]">
            <RichText text={example.body} />
          </p>
        </ChipSays>
        <div className="flex min-w-0 flex-[1.3_1_560px] flex-wrap items-start gap-5 max-sm:flex-[1_1_100%]">
          {example.tables.map((table) => (
            <DataTable key={table.name} {...table} className="flex-auto" />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-x-10 gap-y-8">
        <section
          aria-label="Worked example SQL"
          className="pixel-frame min-w-0 flex-[1.45_1_560px] bg-panel [--frame:var(--color-line)] max-sm:flex-[1_1_100%]"
        >
          <div className="flex items-center gap-4 border-white/8 border-b py-3.5 pr-[18px] pb-4 pl-6">
            <span className="flex-1 font-medium font-mono text-[13px] text-soft">
              example.sql
            </span>
            <PixelButton
              tone="quiet"
              onClick={() => edit(sql)}
              disabled={running || schema === sql}
            >
              Reset
            </PixelButton>
            <PixelButton onClick={createTables} disabled={running}>
              Run
            </PixelButton>
          </div>
          <div
            aria-live="polite"
            className="min-h-12 border-white/8 border-b bg-[#163039] px-6 py-3"
          >
            <RunResult output={output} />
          </div>
          <LazySqlEditor
            label="Worked example SQL"
            value={schema}
            onChange={edit}
            markedText={
              openReason === null
                ? undefined
                : example.reasons[openReason]?.line
            }
          />
        </section>

        <section
          aria-label="Why it's written this way"
          className="min-w-0 flex-[1_1_380px] max-sm:flex-[1_1_100%] lg:sticky lg:top-6"
        >
          <PanelTitle>Why it's written this way</PanelTitle>
          <div className="mt-2">
            {example.reasons.map((reason, index) => {
              const open = openReason === index;
              return (
                <div key={reason.title} className="border-white/8 border-b">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenReason(open ? null : index)}
                    className={cn(
                      "block min-h-12 w-full py-3 text-left font-pixel text-2xl leading-6 outline-offset-0",
                      open && "text-learn",
                    )}
                  >
                    {reason.title}
                  </button>
                  {open && (
                    <p className="pb-3.5 text-soft">
                      <RichText text={reason.body} />
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section
        aria-label="Try to break it"
        className="pixel-frame flex flex-wrap gap-x-10 gap-y-7 bg-panel p-6 [--frame:var(--color-line)]"
      >
        <div className="min-w-0 flex-[1_1_380px] max-sm:flex-[1_1_100%]">
          <PanelTitle>Try to break it</PanelTitle>
          <p className="mt-1.5 text-soft">
            These run on the SQL above, in a real Postgres inside your browser.
            Edit the tables and try again.
          </p>
          <div className="mt-[18px] flex flex-wrap gap-x-4 gap-y-[18px] px-1">
            {example.tries.map((option, index) => (
              <ChoiceButton
                key={option.label}
                state={
                  output.kind === "tried" && output.index === index
                    ? "picked"
                    : "idle"
                }
                onClick={() => attempt(index)}
                className="text-[22px] leading-[22px]"
              >
                {option.label}
              </ChoiceButton>
            ))}
          </div>
        </div>
        <div
          aria-live="polite"
          className="min-h-[180px] min-w-0 flex-[1.4_1_460px] max-sm:flex-[1_1_100%]"
        >
          <TryOutput output={output} tries={example.tries} />
        </div>
      </section>

      <StageFooter>
        <PixelLink tone="quiet" href={stageHref(unit, "concept")}>
          Back to the concept
        </PixelLink>
        <PixelLink href={stageHref(unit, "warm-up")}>
          Start the warm-up
        </PixelLink>
      </StageFooter>
    </StageMain>
  );
}

const SETUP_HELP = {
  schema: "Your SQL has a mistake, so the tables weren't created.",
  seed: "Your tables were created, but the sample rows don't fit them. Reset the example to get back to a version that works.",
};

function RunResult({ output }: { output: Output }) {
  if (output.kind === "idle" || output.by === "try") {
    return (
      <p className="text-muted">Press Run to create these tables for real.</p>
    );
  }
  switch (output.kind) {
    case "running":
      return <Running />;
    case "engine_failed":
      return <EngineFailed />;
    case "checked":
      return output.failure ? (
        <SetupError failure={output.failure} />
      ) : (
        <p className="text-pass">
          Your SQL works. The tables were created and the sample rows fit.
        </p>
      );
  }
}

function Running() {
  return (
    <p className="text-muted">
      Running… The first run takes a moment to start Postgres.
    </p>
  );
}

function EngineFailed() {
  return (
    <p className="text-fail-text">
      Postgres didn't start in this browser. Reload the page and run it again.
    </p>
  );
}

function SetupError({ failure }: { failure: SetupFailure }) {
  return (
    <>
      <ErrorLine text={failure.error} />
      <p className="mt-2.5 text-soft">{SETUP_HELP[failure.step]}</p>
    </>
  );
}

function TryOutput({
  output,
  tries,
}: {
  output: Output;
  tries: Example["tries"];
}) {
  if (output.kind === "idle" || output.by === "run") {
    return <p className="text-muted">Pick one to see what Postgres does.</p>;
  }
  switch (output.kind) {
    case "running":
      return <Running />;
    case "engine_failed":
      return <EngineFailed />;
    case "tried": {
      const { result } = output;
      if (result.status === "setup_failed") {
        return <SetupError failure={result} />;
      }
      const attempt = tries[output.index];
      if (!attempt) return null;
      const accepted = result.status === "accepted";
      return (
        <>
          <pre className="whitespace-pre-wrap font-mono text-[13px] leading-[22px]">
            <SqlText sql={attempt.sql} />
          </pre>
          {accepted ? (
            <AcceptedRows result={result} followUp={attempt.followUp} />
          ) : (
            <ErrorLine text={result.error} />
          )}
          <p className="mt-2.5 text-soft">
            <RichText text={accepted ? attempt.accepted : attempt.rejected} />
          </p>
        </>
      );
    }
  }
}

function AcceptedRows({
  result: { rows, changed },
  followUp,
}: {
  result: Extract<TryResult, { status: "accepted" }>;
  followUp?: string;
}) {
  return (
    <>
      {changed !== null && (
        <p className="mt-1.5 font-mono text-[13px] text-pass">
          Accepted, {changed} {changed === 1 ? "row" : "rows"} changed
        </p>
      )}
      {changed !== null && followUp && (
        <pre className="mt-2.5 whitespace-pre-wrap font-mono text-[13px] leading-[22px]">
          <SqlText sql={followUp} />
        </pre>
      )}
      {rows &&
        (rows.columns[0] === "QUERY PLAN" ? (
          <pre className="mt-2 overflow-x-auto bg-night px-3.5 py-2.5 font-mono text-[13px] leading-[22px]">
            {rows.rows.join("\n")}
          </pre>
        ) : rows.rows.length > 0 ? (
          <DataTable
            columns={plain(rows.columns)}
            rows={rows.rows.map(plain)}
            className="mt-2 w-fit max-w-full bg-night"
          />
        ) : (
          <p className="mt-1.5 font-mono text-[13px] text-muted">No rows</p>
        ))}
    </>
  );
}

function ErrorLine({ text }: { text: string }) {
  return (
    <p className="mt-1.5 break-words font-mono text-[13px] text-fail-text leading-[22px]">
      ERROR: {text}
    </p>
  );
}
