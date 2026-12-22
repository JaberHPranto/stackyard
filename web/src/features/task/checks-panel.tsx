import { PixelLink } from "@/components/pixel-button";
import { Sprite } from "@/components/sprite";
import type { LabUnit, Task } from "@/features/lab/schema";
import { stageHref } from "@/features/lab/stages";
import type { UnitProgress } from "@/features/progress/progress";
import { Stars } from "@/features/progress/stars";
import { cn } from "@/lib/cn";
import type { CheckFailure, RunResult } from "./runner";

export type RunState = { attempt: number } & (
  | { status: "idle" | "running" | "unreachable" }
  | { status: "done"; result: RunResult }
);

type Props = {
  unit: string;
  checks: Task["checks"];
  run: RunState;
  isSample: boolean;
  progress: UnitProgress;
  card: (NonNullable<LabUnit["card"]> & { summary: string }) | undefined;
};

export function ChecksPanel({
  unit,
  checks,
  run,
  isSample,
  progress,
  card,
}: Props) {
  const result = run.status === "done" ? run.result : null;
  const outcomes = new Map(
    result?.status === "finished"
      ? result.checks.map((check) => [check.id, check])
      : [],
  );
  const rows = checks.map((check) => {
    const outcome = outcomes.get(check.id);
    return {
      ...check,
      failure: outcome?.failure ?? null,
      state: !outcome ? "waiting" : outcome.failure ? "failed" : "passed",
    };
  });
  const passed = rows.filter((row) => row.state === "passed").length;
  const allPassed = passed === checks.length;

  const headline =
    run.status === "running"
      ? "Running your checks"
      : run.status === "unreachable"
        ? "The runner didn't answer"
        : result?.status === "sql_error"
          ? "Postgres stopped at an error"
          : !result
            ? `${checks.length} checks to pass`
            : allPassed
              ? `All ${checks.length} checks pass`
              : `${passed} of ${checks.length} checks pass`;

  return (
    <section
      aria-label="Checks"
      className="flex min-w-0 flex-[1.25_1_340px] flex-col gap-4"
    >
      <div aria-live="polite">
        <div aria-hidden="true" className="flex gap-2.5">
          {rows.map((row) => (
            <Sprite
              key={row.id}
              name={row.state === "failed" ? "gem-fail" : "gem"}
              scale={3}
              className={cn(row.state === "waiting" && "opacity-35 grayscale")}
            />
          ))}
        </div>
        <h2
          className={cn(
            "mt-3 font-pixel text-4xl leading-[35px]",
            allPassed && "text-pass",
          )}
        >
          {headline}
        </h2>
        {run.attempt > 0 && (
          <span className="text-[14px] text-muted">Attempt {run.attempt}</span>
        )}
      </div>

      {isSample && (
        <p className="border-task border-l-4 pl-3.5 text-[14px] text-soft leading-[21px]">
          <strong className="text-task">Sample results.</strong> The runner
          isn't connected yet, so your SQL is saved but not run, and no stars
          are earned.
        </p>
      )}

      {run.status === "unreachable" && (
        <p className="text-soft">
          Your SQL is saved. Check that the runner is started, then run the
          checks again.
        </p>
      )}

      {result?.status === "sql_error" && (
        <FailCard title={`Fix ${result.file}.sql first`}>
          <p className="break-words font-mono text-[13px]">
            ERROR: {result.message}
          </p>
        </FailCard>
      )}

      {rows.map(
        (row) =>
          row.failure && (
            <FailCard key={row.id} title={row.title}>
              <FailureDetails failure={row.failure} />
            </FailCard>
          ),
      )}

      <ul>
        {rows
          .filter((row) => row.state !== "failed")
          .map((row) => (
            <li
              key={row.id}
              className="flex gap-3 border-white/8 border-b py-3 leading-[22px]"
            >
              {row.state === "passed" ? (
                <Tick />
              ) : (
                <span className="w-5 flex-none text-center text-muted">·</span>
              )}
              {row.title}
            </li>
          ))}
      </ul>

      {allPassed && (
        <div className="pixel-frame m-1 bg-chalk p-[18px] text-coal [--frame:var(--color-task)]">
          {isSample ? (
            <p className="mb-[18px]">
              This is where your stars and concept card will appear. You can
              still explain your choice to Chip.
            </p>
          ) : (
            <Reward progress={progress} card={card} />
          )}
          <PixelLink
            tone="pass"
            href={stageHref(unit, "reflect")}
            className="ml-1"
          >
            Explain a choice
          </PixelLink>
        </div>
      )}
    </section>
  );
}

function Reward({ progress, card }: Pick<Props, "progress" | "card">) {
  return (
    <>
      {card && (
        <div className="flex items-center gap-[18px]">
          <Sprite name={card.art} scale={4} />
          <div>
            <h3 className="font-pixel text-[30px] leading-[29px]">
              You earned {card.name}
            </h3>
            <p className="mt-1 text-[14px] leading-[21px]">{card.summary}</p>
          </div>
        </div>
      )}
      <Stars progress={progress} className="mt-3.5 mb-[18px] flex gap-2" />
    </>
  );
}

function FailCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="pixel-frame m-1 bg-fail px-[18px] py-4 [--frame:var(--color-boss)]">
      <h3 className="mb-3.5 font-pixel text-[#ffc9bd] text-[26px] leading-[25px]">
        {title}
      </h3>
      {children}
    </div>
  );
}

function FailureDetails({ failure }: { failure: CheckFailure }) {
  return (
    <dl className="grid grid-cols-[78px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-[14px] leading-[21px]">
      <dt className="text-[#dcbcba]">Tried</dt>
      <dd>{failure.tried}</dd>
      <dt className="text-[#dcbcba]">Expected</dt>
      <dd>{failure.expected}</dd>
      <dt className="text-[#dcbcba]">Got</dt>
      <dd>{failure.got}</dd>
    </dl>
  );
}

function Tick() {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label="Passed"
      className="mt-px size-5 flex-none fill-none stroke-[2.2] stroke-pass"
    >
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}
