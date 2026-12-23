import { z } from "zod";
import { STAGES, type StageId } from "@/features/lab/stages";
import { countStars, NEW_UNIT, type UnitProgress } from "./progress";
import type { SavedProgress } from "./store";

const VERSION = 1;

const count = z.int().nonnegative();
const stageIds = STAGES.map((stage) => stage.id) as [StageId, ...StageId[]];

const unitProgress = z.object({
  stage: z.enum(stageIds),
  warmUpAnswered: count,
  hintsOpened: count,
  solvedWithHints: count.nullable(),
  reflection: z.array(z.string()),
  replies: z.array(z.string().nullable()).default(NEW_UNIT.replies),
  asides: z
    .array(z.object({ question: count, text: z.string(), reply: z.string() }))
    .default(NEW_UNIT.asides),
  explained: z.boolean(),
  draft: z.object({ schema: z.string(), operations: z.string() }),
}) satisfies z.ZodType<UnitProgress>;

const progressFile = z.object({
  app: z.literal("stackyard"),
  version: z.int(),
  savedAt: z.iso.datetime(),
  units: z.record(z.string(), unitProgress),
  lastUnit: z.string().nullable(),
});

export type ProgressFile = z.output<typeof progressFile>;

export function writeProgressFile(
  { units, lastUnit }: SavedProgress,
  now: Date,
) {
  const file: ProgressFile = {
    app: "stackyard",
    version: VERSION,
    savedAt: now.toISOString(),
    units,
    lastUnit,
  };
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
  return {
    name: `stackyard-progress-${day}.json`,
    text: JSON.stringify(file, null, 2),
  };
}

type ReadResult =
  { ok: true; file: ProgressFile } | { ok: false; problem: string };

export function readProgressFile(text: string): ReadResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, problem: "This isn't a Stackyard progress file." };
  }
  const about = progressFile.pick({ app: true, version: true }).safeParse(json);
  if (!about.success) {
    return { ok: false, problem: "This isn't a Stackyard progress file." };
  }
  if (about.data.version > VERSION) {
    return {
      ok: false,
      problem:
        "A newer Stackyard made this file. Update this one, then try again.",
    };
  }
  const result = progressFile.safeParse(json);
  return result.success
    ? { ok: true, file: result.data }
    : {
        ok: false,
        problem: "This progress file is damaged, so nothing changed.",
      };
}

export function totalStars(units: SavedProgress["units"]) {
  return Object.values(units).reduce((sum, unit) => sum + countStars(unit), 0);
}
