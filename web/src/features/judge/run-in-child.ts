import { type ChildProcess, fork } from "node:child_process";
import path from "node:path";
import {
  type RunResult,
  SQL_LIMIT_MS,
  type Submission,
  type WorkerMessage,
} from "../task/runner";

let child: ChildProcess | undefined;

export function stopChild() {
  child?.removeAllListeners();
  child?.kill();
  child = undefined;
}

/**
 * Runs the checks in another process, so SQL that never ends can be stopped.
 * It stays open between runs, because starting Postgres is the slow part.
 */
export function runInChild(submission: Submission): Promise<RunResult> {
  child ??= fork(path.join(process.cwd(), "judge.mjs"), ["--child"]);
  const active = child;
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fail = (message: string) => {
      clearTimeout(timer);
      stopChild();
      reject(new Error(message));
    };
    active.removeAllListeners();
    active.on("exit", (code) => fail(`The checks stopped with code ${code}.`));
    active.on("message", (message: WorkerMessage) => {
      if (message.type === "ready") {
        timer = setTimeout(() => {
          stopChild();
          resolve({ status: "timed_out" });
        }, SQL_LIMIT_MS);
      } else if (message.type === "crashed") {
        fail(message.message);
      } else {
        clearTimeout(timer);
        resolve(message.result);
      }
    });
    active.send(submission);
  });
}
