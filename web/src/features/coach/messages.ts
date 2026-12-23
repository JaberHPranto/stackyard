import { z } from "zod";

/** What the page sends when a learner has answered one of Chip's questions. */
export const coachRequest = z.object({
  unit: z.string().max(100),
  /** Every answer so far. Chip replies to the last one. */
  answers: z.array(z.string().max(4_000)).min(1).max(10),
  solved: z.boolean(),
  draft: z.object({
    schema: z.string().max(20_000),
    operations: z.string().max(20_000),
  }),
});

export type CoachRequest = z.output<typeof coachRequest>;

export type CoachReply = { reply: string } | { problem: string };
