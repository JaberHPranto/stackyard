import type { PGlite } from "@electric-sql/pglite";
import { errorMessage, wipe } from "@/lib/postgres";
import type { RunResult, Submission } from "../runner";
import type { Suite } from "./check";
import { CheckStopped, LabDatabase } from "./lab-database";
import { OperationsError, parseOperations } from "./operations";
import { checks as entities } from "./units/01-entities";
import { checks as oneToMany } from "./units/02-one-to-many";
import { checks as manyToMany } from "./units/03-many-to-many";
import { checks as constraints } from "./units/04-constraints";
import { checks as historicalValues } from "./units/05-historical-values";
import { checks as upserts } from "./units/06-upserts";
import { checks as joins } from "./units/07-joins-and-aggregates";
import { suite as indexes } from "./units/08-indexes";
import { suite as writeLoad } from "./units/09-write-load";
import { checks as review } from "./units/10-review";

export const SUITES: Record<string, Suite> = {
  "01-entities": { checks: entities },
  "02-one-to-many": { checks: oneToMany },
  "03-many-to-many": { checks: manyToMany },
  "04-constraints": { checks: constraints },
  "05-historical-values": { checks: historicalValues },
  "06-upserts": { checks: upserts },
  "07-joins-and-aggregates": { checks: joins },
  "08-indexes": indexes,
  "09-write-load": writeLoad,
  "10-review": { checks: review },
};

/** Adds the line number, when Postgres says where the mistake is. */
function schemaMessage(error: unknown, sql: string) {
  const position = Number((error as { position?: unknown } | null)?.position);
  if (!position) return errorMessage(error);
  const line = sql.slice(0, position - 1).split("\n").length;
  return `${errorMessage(error)} (line ${line})`;
}

/** Turns a stopped check into its message. Anything else is a fault in the app. */
function stoppedMessage(error: unknown) {
  if (error instanceof CheckStopped) return error.message;
  throw error;
}

/** Runs every check for a unit against the learner's tables. */
export async function runSubmission(
  db: PGlite,
  { unit, schema, operations: file, operationNames }: Submission,
): Promise<RunResult> {
  const suite = SUITES[unit];
  if (!suite) throw new Error(`There are no checks for ${unit}`);

  const createTables = async () => {
    await wipe(db);
    await db.exec(schema);
    // In case the learner's file opened a transaction and didn't end it.
    await db.exec("COMMIT");
  };

  try {
    await createTables();
  } catch (error) {
    return {
      status: "sql_error",
      file: "schema",
      message: schemaMessage(error, schema),
    };
  }

  let operations: ReturnType<typeof parseOperations>;
  try {
    operations = parseOperations(file, operationNames);
  } catch (error) {
    if (!(error instanceof OperationsError)) throw error;
    return { status: "sql_error", file: "operations", message: error.message };
  }

  const lab = new LabDatabase(db, operations);
  if (suite.fill) {
    const problem = await suite.fill(lab).catch(stoppedMessage);
    if (problem) {
      return { status: "sql_error", file: "schema", message: problem };
    }
  }

  const results: Extract<RunResult, { status: "finished" }>["checks"] = [];
  for (const [id, check] of Object.entries(suite.checks)) {
    if (!suite.fill) await createTables();
    const got = await check.run(lab).catch(stoppedMessage);
    const { tried, expected } = check;
    results.push({
      id,
      failure: got === null ? null : { tried, expected, got },
    });
  }
  // An operation that doesn't run can't be measured. Its check says why.
  const bossScore = await suite.bossScore?.(lab).catch((error) => {
    stoppedMessage(error);
    return undefined;
  });
  return { status: "finished", checks: results, bossScore };
}
