import type { PGlite } from "@electric-sql/pglite";
import { errorMessage } from "@/lib/postgres";
import type { Operations } from "./operations";

export type Row = Record<string, unknown>;
type Value = string | number | null;

/** Something in the submission stopped a check. The message is for the learner. */
export class CheckStopped extends Error {}

// Broken constraints, values that don't fit their column, and RAISE EXCEPTION.
// Anything else, such as a syntax error, is a mistake and not a refusal.
const REFUSAL = /^(22|23|P0001)/;

function isRefusal(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && REFUSAL.test(code);
}

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

/** What a check can do: call the learner's operations, and use the starter's tables. */
export class LabDatabase {
  constructor(
    private db: PGlite,
    private operations: Operations,
  ) {}

  /** Calls an operation and returns its rows. */
  async run(name: string, values: Record<string, Value> = {}): Promise<Row[]> {
    try {
      return await this.call(name, values);
    } catch (error) {
      if (error instanceof CheckStopped) throw error;
      throw new CheckStopped(`${name} failed. ERROR: ${errorMessage(error)}`);
    }
  }

  /** Calls an operation that Postgres should refuse. Returns whether it did. */
  async isRefused(name: string, values: Record<string, Value>) {
    try {
      await this.call(name, values);
      return false;
    } catch (error) {
      if (isRefusal(error)) return true;
      if (error instanceof CheckStopped) throw error;
      throw new CheckStopped(`${name} failed. ERROR: ${errorMessage(error)}`);
    }
  }

  /** Brings counts up to date and tidies new rows, as Postgres does in time. */
  async settle() {
    await this.db.exec("VACUUM ANALYZE");
  }

  /** How many 8 kB pages an operation reads, over all its statements. */
  async pagesRead(name: string, values: Record<string, Value>) {
    // The first call reports any mistake in the usual way.
    await this.run(name, values);
    let pages = 0;
    for (const { sql, params } of this.statements(name)) {
      const { rows } = await this.db.query<{ "QUERY PLAN": [{ Plan: Row }] }>(
        `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`,
        bind(name, params, values),
      );
      const plan = rows[0]?.["QUERY PLAN"][0].Plan;
      pages +=
        Number(plan?.["Shared Hit Blocks"]) +
        Number(plan?.["Shared Read Blocks"]);
    }
    return pages;
  }

  /** Goes up by one for each transaction that changes something. */
  async commitCount() {
    const [row] = await this.query(
      "SELECT pg_snapshot_xmax(pg_current_snapshot())::text AS n",
    );
    return Number(row?.n);
  }

  /** Runs the checks' own SQL against tables the starter provides. */
  async query(sql: string, values: Value[] = []): Promise<Row[]> {
    try {
      return (await this.db.query<Row>(sql, values)).rows;
    } catch (error) {
      if (isRefusal(error)) throw error;
      throw new CheckStopped(
        `The checks need the starter's tables, with the same names and columns. ERROR: ${errorMessage(error)}`,
      );
    }
  }

  /** Runs a delete that a foreign key may refuse. */
  async tryDelete(table: string, id: Value) {
    try {
      await this.query(`DELETE FROM ${quote(table)} WHERE id = $1`, [id]);
    } catch (error) {
      if (!isRefusal(error)) throw error;
    }
  }

  /** The id of a row in a starter table. */
  async idOf(table: string, column: string, value: string): Promise<Value> {
    const rows = await this.query(
      `SELECT id::text AS id FROM ${quote(table)} WHERE ${quote(column)} = $1`,
      [value],
    );
    if (!rows[0]) {
      throw new CheckStopped(`${value} isn't in the ${table} table.`);
    }
    return rows[0].id as string;
  }

  /** How many rows the learner's own tables hold, leaving out the starter's. */
  async countRowsOutside(starterTables: string[]) {
    const tables = await this.query(
      `SELECT format('%I.%I', schemaname, tablename) AS name FROM pg_tables
       WHERE schemaname !~ '^pg_' AND schemaname <> 'information_schema'
         AND tablename <> ALL (string_to_array($1, ','))`,
      [starterTables.join(",")],
    );
    let total = 0;
    for (const { name } of tables) {
      const [row] = await this.query(`SELECT count(*)::int AS n FROM ${name}`);
      total += Number(row?.n);
    }
    return total;
  }

  private statements(name: string) {
    const statements = this.operations.get(name) ?? [];
    if (statements.length === 0) {
      throw new CheckStopped(`${name} is still empty in operations.sql.`);
    }
    return statements;
  }

  private async call(name: string, values: Record<string, Value>) {
    const statements = this.statements(name);
    return this.db.transaction(async (tx) => {
      let rows: Row[] = [];
      for (const { sql, params } of statements) {
        rows = (await tx.query<Row>(sql, bind(name, params, values))).rows;
      }
      return rows;
    });
  }
}

/** Puts the values in the order the statement uses them. */
function bind(name: string, params: string[], values: Record<string, Value>) {
  return params.map((param) => {
    const value = values[param];
    if (value === undefined) {
      const known = Object.keys(values).map((key) => `:${key}`);
      throw new CheckStopped(
        `${name} uses :${param}, but ${known.length ? `it can only use ${known.join(", ")}` : "it's given no values"}.`,
      );
    }
    // As text, so Postgres decides what it means for the column's type.
    return value === null ? null : String(value);
  });
}

/** Reads a column, or tells the learner that the operation didn't return it. */
export function read(row: Row, column: string) {
  if (!(column in row)) {
    const got = Object.keys(row).join(", ") || "no columns";
    throw new CheckStopped(
      `There's no column called ${column} in the result. It has ${got}.`,
    );
  }
  return row[column];
}

export function text(row: Row, column: string) {
  return String(read(row, column) ?? "NULL");
}

/** Reads the only row, or says how many came back. */
export function only(rows: Row[], what: string): Row {
  const [row] = rows;
  if (!row || rows.length > 1) {
    throw new CheckStopped(
      `${what} returned ${rows.length === 0 ? "no rows" : `${rows.length} rows`}.`,
    );
  }
  return row;
}

export function listed(rows: Row[], column: string) {
  return rows.map((row) => text(row, column)).join(", ") || "Nothing";
}
