import type { Draft } from "@/features/progress/progress";

export type CheckFailure = { tried: string; expected: string; got: string };

export type CheckResult = { id: string; failure: CheckFailure | null };

export type RunResult =
  | {
      status: "finished";
      checks: CheckResult[];
      /** Only for boss units, when it could be measured. */
      bossScore?: number;
    }
  /** The submission can't be used, so no check could run. */
  | { status: "sql_error"; file: keyof Draft; message: string }
  /** The SQL never finished, such as a query that loops forever. */
  | { status: "timed_out" };

export type Submission = Draft & { unit: string; operationNames: string[] };

/** What the worker sends back. It says when Postgres is up, so only SQL is timed. */
export type WorkerMessage =
  | { type: "ready" }
  | { type: "result"; result: RunResult }
  | { type: "crashed"; message: string };

export const SQL_LIMIT_MS = 20_000;

let worker: Worker | undefined;

function stopWorker() {
  worker?.terminate();
  worker = undefined;
}

/**
 * Runs the checks against Postgres in a worker, so slow SQL can't freeze the
 * page and SQL that never ends can be stopped. Call it once at a time.
 */
export function runChecks(submission: Submission): Promise<RunResult> {
  worker ??= new Worker(new URL("./checks.worker.ts", import.meta.url), {
    type: "module",
  });
  const active = worker;
  return new Promise<RunResult>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fail = (message: string) => {
      clearTimeout(timer);
      stopWorker();
      reject(new Error(message));
    };
    active.onerror = (event) => fail(event.message);
    active.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
      if (data.type === "ready") {
        timer = setTimeout(() => {
          stopWorker();
          resolve({ status: "timed_out" });
        }, SQL_LIMIT_MS);
      } else if (data.type === "crashed") {
        fail(data.message);
      } else {
        clearTimeout(timer);
        resolve(data.result);
      }
    };
    active.postMessage(submission);
  });
}
