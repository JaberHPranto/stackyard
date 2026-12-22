import { z } from "zod";

const cell = z
  .union([z.string(), z.object({ value: z.string(), wrong: z.boolean() })])
  .transform((c) => (typeof c === "string" ? { value: c, wrong: false } : c));

const table = z
  .object({ columns: z.array(cell).min(1), rows: z.array(z.array(cell)) })
  .refine((t) => t.rows.every((row) => row.length === t.columns.length), {
    error: "Every row needs one cell per column",
  });

const namedTable = table.and(
  z.object({ name: z.string(), highlight: z.boolean().default(false) }),
);

const problem = z.object({
  title: z.string(),
  body: z.string(),
  table: namedTable,
  question: z.string(),
  prompt: z.object({ headline: z.string(), body: z.string() }),
  fixes: z
    .array(
      table.and(
        z.object({
          label: z.string(),
          headline: z.string(),
          breaks: z.array(z.string()).min(1),
        }),
      ),
    )
    .min(1),
});

const side = z.object({
  column: z.string(),
  items: z.array(z.string()).min(1),
});

const concept = z.object({
  title: z.string(),
  body: z.string(),
  question: z.string(),
  help: z.string(),
  left: side,
  right: side,
  joinTable: z.string(),
  /** Starting links, as 1-based [left, right] ids. */
  linked: z.array(z.tuple([z.int().positive(), z.int().positive()])),
  takeaway: z.string(),
});

const example = z.object({
  title: z.string(),
  body: z.string(),
  tables: z.array(namedTable),
  reasons: z.array(
    z.object({ title: z.string(), body: z.string(), line: z.string() }),
  ),
  seed: z.string(),
  tries: z
    .array(
      z.object({
        label: z.string(),
        sql: z.string().trim(),
        /** A query to show afterwards, for statements that return no rows. */
        followUp: z.string().optional(),
        accepted: z.string(),
        rejected: z.string(),
      }),
    )
    .min(1),
});

const question = z
  .object({
    prompt: z.string(),
    options: z.array(
      z.object({
        label: z.string(),
        why: z.string(),
        correct: z.boolean().default(false),
      }),
    ),
  })
  .refine((q) => q.options.filter((o) => o.correct).length === 1, {
    error: "A question needs exactly one correct option",
  });

export const lessonSchema = z.object({
  problem,
  concept,
  example,
  warmUp: z.object({
    reference: z.string(),
    questions: z.array(question).min(1),
  }),
});

export const taskSchema = z.object({
  title: z.string(),
  brief: z.string(),
  operations: z.array(
    z.object({
      name: z.string(),
      params: z.array(z.string()),
      summary: z.string(),
    }),
  ),
  checks: z.array(z.object({ id: z.string(), title: z.string() })).min(1),
  hints: z.tuple([z.string(), z.string(), z.string()]),
  card: z.string(),
  reflection: z.object({
    questions: z.array(z.string()).min(1),
    closing: z.string(),
    next: z.string(),
  }),
});

export const labSchema = z.object({
  title: z.string(),
  regions: z.array(z.string()),
  units: z
    .array(
      z.object({
        slug: z.string().regex(/^\d{2}-[a-z-]+$/),
        title: z.string(),
        summary: z.string(),
        boss: z.boolean().default(false),
        card: z
          .object({ name: z.string(), art: z.enum(["table", "key", "link"]) })
          .optional(),
      }),
    )
    .min(1),
});

export type Cell = z.output<typeof cell>;
export type Lesson = z.output<typeof lessonSchema>;
export type Task = z.output<typeof taskSchema>;
export type Lab = z.output<typeof labSchema>;
export type LabUnit = Lab["units"][number];
