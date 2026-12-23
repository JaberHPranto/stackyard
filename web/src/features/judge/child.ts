import { errorMessage, startPostgres } from "@/lib/postgres";
import { runSubmission } from "../task/checks/run-submission";
import type { Submission, WorkerMessage } from "../task/runner";

const send = (message: WorkerMessage) => process.send?.(message);
const database = startPostgres();

process.on("message", async (submission: Submission) => {
  try {
    const db = await database;
    send({ type: "ready" });
    send({ type: "result", result: await runSubmission(db, submission) });
  } catch (error) {
    send({ type: "crashed", message: errorMessage(error) });
  }
});

// Don't stay behind if the judge itself was stopped.
process.on("disconnect", () => process.exit());
