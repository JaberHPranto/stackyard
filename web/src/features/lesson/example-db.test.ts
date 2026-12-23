import { describe, expect, it } from "vitest";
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
