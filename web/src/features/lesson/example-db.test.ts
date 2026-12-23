import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { lessonSchema } from "@/features/lab/schema";
import { checkSetup, runTry } from "./example-db";

const seed = "INSERT INTO pair VALUES (1, 1);";
const guarded = "CREATE TABLE pair (a int, b int, PRIMARY KEY (a, b));";
const unguarded = "CREATE TABLE pair (a int, b int);";
const duplicate = {
  sql: "INSERT INTO pair VALUES (1, 1)",
  followUp: "SELECT * FROM pair",
};

describe("runTry", () => {
  it("reports what Postgres said when it rejects a statement", async () => {
    expect(await runTry({ schema: guarded, seed }, duplicate)).toEqual({
      status: "rejected",
      error: 'duplicate key value violates unique constraint "pair_pkey"',
    });
  });

  it("shows the effect when the learner removed the constraint", async () => {
    expect(await runTry({ schema: unguarded, seed }, duplicate)).toEqual({
      status: "accepted",
      changed: 1,
      rows: {
        columns: ["a", "b"],
        rows: [
          ["1", "1"],
          ["1", "1"],
        ],
      },
    });
  });

  it("starts clean every time", async () => {
    const count = { sql: "SELECT count(*) AS n FROM pair" };
    await runTry({ schema: unguarded, seed }, duplicate);
    expect(await runTry({ schema: unguarded, seed }, count)).toMatchObject({
      rows: { rows: [["1"]] },
    });
  });
});

it("shows dates and money the way Postgres prints them", async () => {
  const sql = "SELECT date '2024-03-01' AS day, 9.50::numeric(8, 2) AS cost";
  expect(await runTry({ schema: "", seed: "" }, { sql })).toMatchObject({
    rows: { rows: [["2024-03-01", "9.50"]] },
  });
});

describe("checkSetup", () => {
  it("tells a mistake in the tables from rows that don't fit", async () => {
    expect(
      await checkSetup({ schema: "CREATE TABEL pair ()", seed }),
    ).toMatchObject({ step: "schema" });
    expect(
      await checkSetup({ schema: "CREATE TABLE other (a int)", seed }),
    ).toMatchObject({ step: "seed" });
    expect(await checkSetup({ schema: guarded, seed })).toBeNull();
  });
});

describe("the page counts in unit 8", () => {
  const unit = path.join(
    import.meta.dirname,
    "../../../../labs/course-platform/units/08-indexes",
  );
  const sql = readFileSync(path.join(unit, "example.sql"), "utf8");
  const lesson = readFileSync(path.join(unit, "lesson.yaml"), "utf8");

  it.each([
    [
      "CREATE INDEX orders_customer_time_idx ON orders (customer_id, placed_at);",
      "",
      736,
    ],
    ["(customer_id, placed_at)", "(customer_id)", 102],
    ["", "", 13],
  ])("%s becomes %s", async (from, to, pages) => {
    const attempt = lessonSchema.parse(parse(lesson)).example.tries[0];
    if (!attempt) throw new Error("The first try shows the newest orders");
    const result = await runTry(
      { schema: sql.replace(from, to), seed: "" },
      attempt,
    );
    const plan =
      result.status === "accepted" ? result.rows?.rows.join("\n") : "";
    const buffers = /Buffers: (.*)/.exec(plan ?? "")?.[1] ?? "";
    const counts = buffers.matchAll(/(?:hit|read)=(\d+)/g);
    expect([...counts].reduce((sum, [, n]) => sum + Number(n), 0)).toBe(pages);
    expect(lesson).toContain(`${pages} pages`);
  });
});
