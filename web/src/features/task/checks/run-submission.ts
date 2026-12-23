import type { PGlite } from "@electric-sql/pglite";
import { errorMessage, wipe } from "@/lib/postgres";
import type { RunResult, Submission } from "../runner";
import type { UnitChecks } from "./check";
import { CheckStopped, LabDatabase } from "./lab-database";
import { OperationsError, parseOperations } from "./operations";
import { checks as entities } from "./units/01-entities";
import { checks as oneToMany } from "./units/02-one-to-many";
import { checks as manyToMany } from "./units/03-many-to-many";
import { checks as constraints } from "./units/04-constraints";
import { checks as historicalValues } from "./units/05-historical-values";
import { checks as upserts } from "./units/06-upserts";
import { checks as joins } from "./units/07-joins-and-aggregates";

export const CHECKS: Record<string, UnitChecks> = {
  "01-entities": entities,
  "02-one-to-many": oneToMany,
  "03-many-to-many": manyToMany,
  "04-constraints": constraints,
  "05-historical-values": historicalValues,
  "06-upserts": upserts,
  "07-joins-and-aggregates": joins,
};

/** Adds the line number, when Postgres says where the mistake is. */
function schemaMessage(error: unknown, sql: string) {
  const position = Number((error as { position?: unknown } | null)?.position);
  if (!position) return errorMessage(error);
  const line = sql.slice(0, position - 1).split("\n").length;
  return `${errorMessage(error)} (line ${line})`;
}

/** Runs every check for a unit, each on freshly created tables. */
export async function runSubmission(
  db: PGlite,
  { unit, schema, operations: file, operationNames }: Submission,
): Promise<RunResult> {
  const unitChecks = CHECKS[unit];
  if (!unitChecks) throw new Error(`There are no checks for ${unit}`);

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
  const results: Extract<RunResult, { status: "finished" }>["checks"] = [];
  for (const [id, check] of Object.entries(unitChecks)) {
    await createTables();
    const got = await check.run(lab).catch((error) => {
      if (error instanceof CheckStopped) return error.message;
      throw error;
    });
    const { tried, expected } = check;
    results.push({
      id,
      failure: got === null ? null : { tried, expected, got },
    });
  }
  return { status: "finished", checks: results };
}
