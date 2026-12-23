import type { Task } from "@/features/lab/schema";
import type { Runner } from "./runner";

/**
 * Stands in until the real runner is connected. It ignores the SQL and
 * alternates between one failed check and a full pass, to show both screens.
 */
export function createSampleRunner({ checks, sampleFailure }: Task): Runner {
  const { check: failingId, ...failure } = sampleFailure;
  let runs = 0;
  return {
    isSample: true,
    async run() {
      await new Promise((resolve) => setTimeout(resolve, 600));
      const failsThisTime = runs++ % 2 === 0;
      return {
        status: "finished",
        checks: checks.map(({ id }) => ({
          id,
          failure: failsThisTime && id === failingId ? failure : null,
        })),
      };
    },
  };
}
