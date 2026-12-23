"use client";

import Link from "next/link";
import { useState } from "react";
import { LazySqlEditor } from "@/components/lazy-sql-editor";
import { PixelButton } from "@/components/pixel-button";
import type { LabUnit, Task } from "@/features/lab/schema";
import type { Draft } from "@/features/progress/progress";
import {
  useProgress,
  useProgressReady,
  useUnitProgress,
} from "@/features/progress/store";
import { cn } from "@/lib/cn";
import { BossBattle } from "./boss-battle";
import { ChecksPanel, type RunState } from "./checks-panel";
import { HintPanel } from "./hint-panel";
import { runChecks } from "./runner";

type Props = {
  unit: string;
  task: Task;
  card: LabUnit["card"];
  /** Where to look something up again. */
  lookUp: { label: string; href: string };
};

const FILES = ["schema", "operations"] as const satisfies Array<keyof Draft>;

function starterFor(task: Task): Draft {
  return {
    schema: task.starter.schema ?? "-- Create the tables this task needs.\n",
    operations:
      task.starter.operations ??
      task.operations
        .map(
          ({ name, params }) =>
            `-- ${name}\n-- uses ${params.map((p) => `:${p}`).join(", ")}\n`,
        )
        .join("\n\n"),
  };
}

export function TaskStage({ unit, task, card, lookUp }: Props) {
  const ready = useProgressReady();
  const progress = useUnitProgress(unit);
  const update = useProgress((state) => state.update);
  const [file, setFile] = useState<keyof Draft>("schema");
  const [run, setRun] = useState<RunState>({ status: "idle", attempt: 0 });
  // Kept while the next run is going, so the boss doesn't recover in between.
  const [bossScore, setBossScore] = useState<number | null>(null);

  const starter = starterFor(task);
  const draft: Draft = {
    schema: progress.draft.schema || starter.schema,
    operations: progress.draft.operations || starter.operations,
  };

  async function startRun() {
    const attempt = run.attempt + 1;
    setRun({ status: "running", attempt });
    try {
      const result = await runChecks({
        unit,
        operationNames: task.operations.map((operation) => operation.name),
        ...draft,
      });
      setRun({ status: "done", attempt, result });
      if (result.status === "finished") {
        setBossScore(result.bossScore ?? null);
      }
      const passed =
        result.status === "finished" &&
        result.checks.every((check) => !check.failure);
      if (passed && progress.solvedWithHints === null) {
        update(unit, { solvedWithHints: progress.hintsOpened });
      }
    } catch (error) {
      console.error(error);
      setRun({ status: "crashed", attempt });
    }
  }

  return (
    <main className="flex flex-wrap items-stretch gap-9 px-6 py-10 sm:px-9">
      {task.boss && <BossBattle boss={task.boss} score={bossScore} />}
      <section
        aria-label="Task"
        className="flex min-w-0 max-w-[560px] flex-[1_1_300px] flex-col gap-6"
      >
        <div>
          <h1 className="text-balance font-pixel text-[42px] leading-[41px]">
            {task.title}
          </h1>
          <p className="mt-3.5 text-soft">{task.brief}</p>
        </div>
        <div>
          <h2 className="mb-2.5 font-bold">Write these operations</h2>
          <ul className="flex flex-col gap-3 text-[14px] text-soft leading-[21px]">
            {task.operations.map((operation) => (
              <li key={operation.name}>
                <code className="block font-medium font-mono text-[13px] text-chalk">
                  {operation.name}
                </code>
                {operation.summary}
              </li>
            ))}
          </ul>
        </div>
        <Link
          href={lookUp.href}
          className="inline-flex min-h-11 items-center self-start font-semibold text-learn"
        >
          {lookUp.label}
        </Link>
        <HintPanel
          hints={task.hints}
          opened={progress.hintsOpened}
          onOpen={() => update(unit, { hintsOpened: progress.hintsOpened + 1 })}
        />
      </section>

      <section
        aria-label="Your SQL"
        className="pixel-frame flex min-w-0 flex-[2.2_1_560px] flex-col bg-panel [--frame:var(--color-line)] max-sm:flex-[1_1_100%]"
      >
        <div className="flex flex-wrap items-center gap-2 border-white/8 border-b py-3.5 pr-[18px] pb-4 pl-3">
          {FILES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={file === name}
              onClick={() => setFile(name)}
              className={cn(
                "min-h-11 px-3.5 font-medium font-mono text-[13px] outline-offset-0",
                file === name ? "bg-raised text-chalk" : "text-muted",
              )}
            >
              {name}.sql
            </button>
          ))}
          <span className="flex-1 pr-2 text-right text-[13px] text-muted max-sm:hidden">
            Saves as you type
          </span>
          <PixelButton
            onClick={startRun}
            disabled={!ready || run.status === "running"}
          >
            {run.status === "running" ? "Running…" : "Run checks"}
          </PixelButton>
        </div>
        {ready && (
          <LazySqlEditor
            key={file}
            label={`${file}.sql`}
            value={draft[file]}
            onChange={(value) =>
              update(unit, { draft: { ...draft, [file]: value } })
            }
            minHeight="480px"
          />
        )}
      </section>

      <ChecksPanel
        unit={unit}
        checks={task.checks}
        run={run}
        progress={progress}
        card={card && { ...card, summary: task.card }}
      />
    </main>
  );
}
