import type { CheckResult, Runner } from "./runner";

/**
 * Stands in until the real runner is connected. It ignores the SQL and
 * alternates between one failed check and a full pass, to show both screens.
 */
export function createSampleRunner(checkIds: string[]): Runner {
  let runs = 0;
  return {
    isSample: true,
    async run() {
      await new Promise((resolve) => setTimeout(resolve, 600));
      const failsThisTime = runs++ % 2 === 0;
      const checks: CheckResult[] = checkIds.map((id, index) => ({
        id,
        failure:
          failsThisTime && index === 0
            ? {
                tried: "Added Rafi at position 2, then Mitu at position 1",
                expected: "Mitu, Rafi",
                got: "Rafi, Mitu",
              }
            : null,
      }));
      return { status: "finished", checks };
    },
  };
}
