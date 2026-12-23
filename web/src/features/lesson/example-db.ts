import type { PGlite, Results } from "@electric-sql/pglite";

export type QueryRows = { columns: string[]; rows: string[][] };

export type TryResult =
  | { status: "accepted"; rows: QueryRows | null; changed: number | null }
  | { status: "rejected"; error: string }
  /** The learner's own SQL, or the sample rows, failed before the try could run. */
  | { status: "setup_failed"; step: "schema" | "seed"; error: string };

type Setup = { schema: string; seed: string };
type Try = { sql: string; followUp?: string };

// Starting Postgres takes over a second, so every run shares one database.
let database: Promise<PGlite> | undefined;

function openDatabase() {
  database ??= import("@electric-sql/pglite")
    .then(({ PGlite, types }) => {
      // Show dates the way Postgres prints them, not as JavaScript dates.
      const asText = (value: string) => value;
      return PGlite.create({
        parsers: {
          [types.DATE]: asText,
          [types.TIMESTAMP]: asText,
          [types.TIMESTAMPTZ]: asText,
        },
      });
    })
    .catch((error) => {
      database = undefined;
      throw error;
    });
  return database;
}

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function toRows(result: Results<Record<string, unknown>>): QueryRows {
  const columns = result.fields.map((field) => field.name);
  return {
    columns,
    rows: result.rows.map((row) =>
      columns.map((column) =>
        row[column] === null ? "NULL" : String(row[column]),
      ),
    ),
  };
}

const WIPE = `
  ROLLBACK;
  RESET ALL;
  DROP SCHEMA public CASCADE;
  CREATE SCHEMA public;
`;

let lastRun: Promise<unknown> = Promise.resolve();

/** Gives each run an empty database. Runs wait their turn, because they share it. */
function withCleanDatabase<T>(use: (db: PGlite) => Promise<T>) {
  const run = lastRun.then(async () => {
    const db = await openDatabase();
    await db.exec(WIPE);
    return use(db);
  });
  lastRun = run.catch(() => {});
  return run;
}

async function setUp(db: PGlite, { schema, seed }: Setup) {
  for (const [step, sql] of [
    ["schema", schema],
    ["seed", seed],
  ] as const) {
    try {
      await db.exec(sql);
    } catch (error) {
      return { status: "setup_failed", step, error: message(error) } as const;
    }
  }
  return null;
}

/** Runs one try on freshly created tables, so tries can't affect each other. */
export function runTry(setup: Setup, attempt: Try): Promise<TryResult> {
  return withCleanDatabase(async (db) => {
    const failure = await setUp(db, setup);
    if (failure) return failure;
    try {
      const result = await db.query<Record<string, unknown>>(attempt.sql);
      if (result.fields.length > 0) {
        return { status: "accepted", rows: toRows(result), changed: null };
      }
      const after = attempt.followUp
        ? toRows(await db.query<Record<string, unknown>>(attempt.followUp))
        : null;
      return {
        status: "accepted",
        rows: after,
        changed: result.affectedRows ?? null,
      };
    } catch (error) {
      return { status: "rejected", error: message(error) };
    }
  });
}

/** Checks that the learner's tables can be created and hold the sample rows. */
export function checkSetup(setup: Setup) {
  return withCleanDatabase((db) => setUp(db, setup));
}
