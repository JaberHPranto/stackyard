import type { LabDatabase } from "./lab-database";

export type Check = {
  tried: string;
  expected: string;
  /** Runs on fresh tables. Returns what went wrong, or null when it passes. */
  run: (lab: LabDatabase) => Promise<string | null>;
};

/** The checks for one unit, by the ids in its task.yaml. */
export type UnitChecks = Record<string, Check>;

export type Suite = {
  checks: UnitChecks;
  /** Fills the tables once for every check. Without it, each gets empty ones. */
  fill?: (lab: LabDatabase) => Promise<void>;
  /** Measures the boss, once the checks have run. */
  bossScore?: (lab: LabDatabase) => Promise<number>;
};

/** Passes when both match. Otherwise the difference is what the learner got. */
export function same(got: string, expected: string) {
  return got === expected ? null : got;
}
