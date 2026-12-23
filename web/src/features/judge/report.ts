import type { Task } from "../lab/schema";
import type { RunResult } from "../task/runner";

const indent = (label: string, text: string) =>
  `      ${label.padEnd(10)}${text.replaceAll("\n", `\n${" ".repeat(16)}`)}`;

export function hasPassed(result: RunResult) {
  return (
    result.status === "finished" &&
    result.checks.every((check) => check.failure === null)
  );
}

/** What the judge prints after a run. */
export function report(task: Task, result: RunResult) {
  if (result.status === "sql_error") {
    return `ERROR in ${result.file}.sql\n  ${result.message}\n\nNo checks ran. Fix this first.`;
  }
  if (result.status === "timed_out") {
    return "STOPPED after 20 seconds\n  Look for a query that never ends, or a join with no condition.";
  }

  const lines = task.checks.flatMap(({ id, title }) => {
    const failure = result.checks.find((check) => check.id === id)?.failure;
    if (!failure) return [`PASS  ${title}`];
    return [
      `FAIL  ${title}`,
      indent("Tried:", failure.tried),
      indent("Expected:", failure.expected),
      indent("Got:", failure.got),
    ];
  });
  const passed = result.checks.filter((check) => !check.failure).length;
  lines.push("", `${passed} of ${task.checks.length} checks passed`);
  if (task.boss && result.bossScore !== undefined) {
    const { name, measure, target } = task.boss;
    const score = result.bossScore.toLocaleString("en");
    const state = result.bossScore <= target ? "beaten" : "still standing";
    lines.push(`${name} is ${state}. ${measure}: ${score}, target ${target}`);
  }
  return lines.join("\n");
}
