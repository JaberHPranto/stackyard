import type { PGlite } from "@electric-sql/pglite";
import { errorMessage, startPostgres } from "@/lib/postgres";
import { runSubmission } from "./checks/run-submission";
import type { Submission, WorkerMessage } from "./runner";

let database: Promise<PGlite> | undefined;

const send = (message: WorkerMessage) => self.postMessage(message);

self.onmessage = async ({ data }: MessageEvent<Submission>) => {
  try {
    // Kept between runs, because starting Postgres is the slow part.
    database ??= startPostgres();
    const db = await database;
    send({ type: "ready" });
    send({ type: "result", result: await runSubmission(db, data) });
  } catch (error) {
    send({ type: "crashed", message: errorMessage(error) });
  }
};
