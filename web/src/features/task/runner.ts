import type { Draft } from "@/features/progress/progress";

export type CheckFailure = { tried: string; expected: string; got: string };

export type CheckResult = { id: string; failure: CheckFailure | null };

export type RunResult =
  | { status: "finished"; checks: CheckResult[] }
  /** Postgres refused the submission before any check could run. */
  | { status: "sql_error"; file: keyof Draft; message: string };

export type Submission = Draft & { unit: string };

/**
 * The only thing the task page knows about running checks. When the API exists,
 * write a Runner that calls it and return that from getRunner instead.
 */
export type Runner = {
  /** Sample runners never earn stars, because they don't read the SQL. */
  isSample: boolean;
  run: (submission: Submission) => Promise<RunResult>;
};
