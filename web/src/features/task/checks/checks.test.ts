import { readFileSync } from "node:fs";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { type Task, taskSchema } from "@/features/lab/schema";
import { startPostgres } from "@/lib/postgres";
import type { Submission } from "../runner";
import { ANSWERS } from "./answers";
import { runSubmission, SUITES } from "./run-submission";

const UNITS = path.join(
  import.meta.dirname,
  "../../../../../labs/course-platform/units",
);

function readTask(unit: string): Task {
  const file = path.join(UNITS, unit, "task.yaml");
  return taskSchema.parse(parse(readFileSync(file, "utf8")));
}

let db: PGlite;
beforeAll(async () => {
  db = await startPostgres();
});

async function failures(submission: Submission) {
  const result = await runSubmission(db, submission);
  if (result.status !== "finished") return result;
  return Object.fromEntries(
    result.checks.flatMap(({ id, failure }) =>
      failure ? [[id, failure.got]] : [],
    ),
  );
}

describe.each(Object.keys(SUITES))("%s", (unit) => {
  const task = readTask(unit);
  const operationNames = task.operations.map((operation) => operation.name);
  const answers = ANSWERS[unit];
  if (!answers) throw new Error(`answers.ts has nothing for ${unit}`);
  const submit = (answer: { schema: string; operations: string }) =>
    failures({ unit, operationNames, ...answer });

  it("has a check for every line on the task page", () => {
    expect(Object.keys(SUITES[unit]?.checks ?? {})).toEqual(
      task.checks.map((check) => check.id),
    );
  });

  it.each(Object.entries(answers.right))("passes: %s", async (_, answer) => {
    expect(await submit(answer)).toEqual({});
  });

  it.each(answers.wrong)("%s fails %s", async (_, check, from, to) => {
    const [good] = Object.values(answers.right);
    if (!good) throw new Error("Needs a right answer to change");
    const swap = (text: string) => text.replace(from, () => to);
    const bad = {
      schema: swap(good.schema),
      operations: swap(good.operations),
    };
    expect(bad).not.toEqual(good);
    const found = await submit(bad);
    expect(found).toHaveProperty(check);
  });

  it.runIf(task.boss)("measures the boss", async () => {
    const [good] = Object.values(answers.right);
    const score = async (answer: typeof good) => {
      const result = await runSubmission(db, {
        unit,
        operationNames,
        schema: answer?.schema ?? "",
        operations: answer?.operations ?? "",
      });
      return result.status === "finished" ? result.bossScore : result;
    };
    const { schema = "", operations = "" } = task.starter;
    expect(await score({ schema, operations })).toBe(task.boss?.start);
    expect(await score(good)).toBeLessThanOrEqual(task.boss?.target ?? 0);
  });

  const { schema, operations } = task.starter;
  it.runIf(schema)("the starter's tables work as they are", async () => {
    const blank = operationNames.map((name) => `-- ${name}\n`).join("\n");
    const found = await submit({
      schema: schema ?? "",
      operations: operations ?? blank,
    });
    expect(found).not.toHaveProperty("status");
    expect(Object.keys(found).length).toBeGreaterThan(0);
  });
});

describe("a submission that can't be checked", () => {
  const unit = "03-many-to-many";
  const good = Object.values(ANSWERS[unit]?.right ?? {})[0];
  if (!good) throw new Error("Needs an answer");
  const operationNames = readTask(unit).operations.map((o) => o.name);

  it("says which line of the schema is wrong", async () => {
    const schema = "CREATE TABLE a (\n  id int\n  name text\n);";
    expect(await failures({ unit, operationNames, ...good, schema })).toEqual({
      status: "sql_error",
      file: "schema",
      message: 'syntax error at or near "name" (line 3)',
    });
  });

  it("names an operation that is missing", async () => {
    const operations = good.operations.replace("-- add_instructor", "");
    expect(
      await failures({ unit, operationNames, ...good, operations }),
    ).toMatchObject({ status: "sql_error", file: "operations" });
  });

  it("leaves nothing behind for the next run", async () => {
    const schema = `CREATE SCHEMA extra; CREATE TABLE extra.t (); BEGIN; ${good.schema}`;
    const submission = { unit, operationNames, ...good, schema };
    expect(await failures(submission)).toEqual({});
    expect(await failures(submission)).toEqual({});
  });
});
