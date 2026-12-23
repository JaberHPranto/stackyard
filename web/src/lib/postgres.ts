import type { PGlite } from "@electric-sql/pglite";

/** Starts an empty Postgres inside this page or worker. Takes over a second. */
export async function startPostgres(): Promise<PGlite> {
  const { PGlite, types } = await import("@electric-sql/pglite");
  // Show dates the way Postgres prints them, not as JavaScript dates.
  const asText = (value: string) => value;
  return PGlite.create({
    parsers: {
      [types.DATE]: asText,
      [types.TIMESTAMP]: asText,
      [types.TIMESTAMPTZ]: asText,
    },
  });
}

/** Removes everything earlier SQL left behind, including extra schemas. */
export async function wipe(db: PGlite) {
  await db.exec(`
    ROLLBACK;
    RESET ALL;
    DO $$
    DECLARE name text;
    BEGIN
      FOR name IN
        SELECT nspname FROM pg_namespace
        WHERE nspname !~ '^pg_' AND nspname <> 'information_schema'
      LOOP
        EXECUTE format('DROP SCHEMA %I CASCADE', name);
      END LOOP;
    END $$;
    CREATE SCHEMA public;
  `);
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
