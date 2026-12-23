import { expect, it } from "vitest";
import type { Task } from "../lab/schema";
import { hasPassed, report } from "./report";

const task = {
  checks: [
    { id: "a", title: "Saves a book" },
    { id: "b", title: "Refuses a copy" },
  ],
  boss: { name: "The Snail", measure: "Pages read", target: 60 },
} as Task;
const failure = {
  tried: "Saved it twice",
  expected: "An error",
  got: "2 rows",
};

it("shows what failed and why", () => {
  const result = {
    status: "finished" as const,
    checks: [
      { id: "a", failure: null },
      { id: "b", failure },
    ],
    bossScore: 1484,
  };
  expect(hasPassed(result)).toBe(false);
  expect(report(task, result)).toBe(
    [
      "PASS  Saves a book",
      "FAIL  Refuses a copy",
      "      Tried:    Saved it twice",
      "      Expected: An error",
      "      Got:      2 rows",
      "",
      "1 of 2 checks passed",
      "The Snail is still standing. Pages read: 1,484, target 60",
    ].join("\n"),
  );
});

it("passes only when every check does", () => {
  const checks = task.checks.map(({ id }) => ({ id, failure: null }));
  expect(hasPassed({ status: "finished", checks })).toBe(true);
  expect(hasPassed({ status: "timed_out" })).toBe(false);
});
