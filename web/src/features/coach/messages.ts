import { z } from "zod";

export const MAX_ANSWER = 4_000;
/** Enough for Chip to follow the conversation. */
export const MAX_ASIDES = 6;

const message = z.string().max(MAX_ANSWER);

/** What the page sends when a learner writes to Chip. */
export const coachRequest = z.object({
  unit: z.string().max(100),
  /** Answers to the questions before this one. */
  answers: z.array(message).max(10),
  /** What was already said about this question. */
  asides: z
    .array(z.object({ text: message, reply: z.string().max(10_000) }))
    .max(MAX_ASIDES),
  /** An answer to this question, or a request for help with it. */
  text: message.min(1),
  solved: z.boolean(),
  draft: z.object({
    schema: z.string().max(20_000),
    operations: z.string().max(20_000),
  }),
});

export type CoachRequest = z.output<typeof coachRequest>;

export type CoachReply =
  /** `answered` is false when the learner asked for help, so the question stays open. */
  { reply: string; answered: boolean } | { problem: string };
