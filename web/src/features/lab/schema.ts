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
          /** Set when the fix makes a different table. */
          name: z.string().optional(),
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

const conceptBase = z.object({
  title: z.string(),
  body: z.string(),
  question: z.string(),
  help: z.string(),
  takeaway: z.string(),
});

/** Link two lists, and watch each link become a row. */
const linkGrid = conceptBase.extend({
  kind: z.literal("link-grid"),
  left: side,
  right: side,
  joinTable: z.string(),
  /** Starting links, as 1-based [left, right] ids. */
  linked: z.array(z.tuple([z.int().positive(), z.int().positive()])),
});

/** Put each fact in the table it describes. */
const sortFacts = conceptBase
  .extend({
    kind: z.literal("sort-facts"),
    tables: z.array(z.string()).min(2),
    facts: z
      .array(
        z.object({
          label: z.string(),
          column: z.string(),
          /** What to say for each table. Only the right one becomes a column. */
          answers: z.record(z.string(), z.string()),
          belongsTo: z.string(),
        }),
      )
      .min(1),
  })
  .refine(
    (c) =>
      c.facts.every(
        (fact) =>
          c.tables.includes(fact.belongsTo) &&
          c.tables.every((name) => name in fact.answers),
      ),
    { error: "Every fact needs an answer for each table, and a home in one" },
  );

const list = z.object({
  table: z.string(),
  /** The column that shows each item. */
  column: z.string(),
  items: z.array(z.string()).min(1),
});

/** Pick one parent for each child row, and watch its foreign key. */
const pickParent = conceptBase
  .extend({
    kind: z.literal("pick-parent"),
    child: list,
    parent: list.refine((p) => p.items.length > 1, {
      error: "parent needs at least two items to choose between",
    }),
    /** The foreign key column on the child. */
    link: z.string(),
    /** The parent id each child starts with, counting from 1. */
    start: z.array(z.int().positive()),
  })
  .refine(
    (c) =>
      c.start.length === c.child.items.length &&
      c.start.every((id) => id <= c.parent.items.length),
    { error: "start needs the id of a real parent for every child" },
  );

/** Step through versions of one situation, with the table after each step. */
const walkthrough = conceptBase.extend({
  kind: z.literal("walkthrough"),
  scenarios: z
    .array(
      z.object({
        label: z.string(),
        steps: z
          .array(
            z.object({
              /** Who acts, when more than one can. */
              actor: z.string().optional(),
              text: z.string(),
              table: namedTable,
            }),
          )
          .min(1),
        ending: z.object({ good: z.boolean(), text: z.string() }),
      }),
    )
    .min(2),
});

const concept = z.discriminatedUnion("kind", [
  walkthrough,
  linkGrid,
  sortFacts,
  pickParent,
]);

const link = z.object({
  title: z.string(),
  url: z.url({ protocol: /^https$/ }),
  note: z.string(),
});

const sources = z.object({
  /** Pages the lesson's facts were checked against. */
  basedOn: z.array(link).min(1),
  goDeeper: z.object({ read: link, watch: link.optional() }),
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
        /** What Postgres does with the unedited example. Tested by content.test.ts. */
        outcome: z.enum(["accepted", "rejected"]),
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
  goals: z.array(z.string()).min(2).max(4),
  recap: z.array(z.string()).min(3).max(6),
  problem,
  concept,
  example,
  warmUp: z.object({
    /** SQL from the example, to look at while answering. */
    reference: z.string().optional(),
    questions: z.array(question).min(1),
  }),
  sources,
});

/** What a review unit has in place of a lesson. */
export const reviewSchema = lessonSchema.pick({
  recap: true,
  warmUp: true,
  sources: true,
});

const boss = z.object({
  name: z.string(),
  art: z.enum(["snail", "flood"]),
  /** What each picture shows, for people who can't see it. */
  scene: z.string(),
  beatenScene: z.string(),
  /** Names the number that the checks measure. */
  measure: z.string(),
  /** What the starter scores. Tested by checks.test.ts. */
  start: z.int().positive(),
  target: z.int().positive(),
  goal: z.string(),
  move: z.string(),
  beaten: z.string(),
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
  boss: boss.optional(),
  /** Early units hand over part of the answer. Replaces the generated comments. */
  starter: z
    .object({ schema: z.string(), operations: z.string() })
    .partial()
    .default({}),
  hints: z.tuple([z.string(), z.string(), z.string()]),
  card: z.string(),
  reflection: z.object({
    questions: z.array(z.string()).min(1),
    closing: z.string(),
    next: z.string(),
  }),
});

export const labSchema = z
  .object({
    title: z.string(),
    regions: z.array(z.object({ name: z.string(), goal: z.string() })),
    units: z
      .array(
        z.object({
          slug: z.string().regex(/^\d{2}-[a-z-]+$/),
          title: z.string(),
          region: z.string(),
          /** Finishes "After this unit you can...". */
          outcome: z.string(),
          summary: z.string(),
          boss: z.boolean().default(false),
          /** Has review.yaml and a task, with no lesson or example. */
          review: z.boolean().default(false),
          card: z
            .object({
              name: z.string(),
              art: z.enum([
                "table",
                "key",
                "link",
                "shield",
                "receipt",
                "arrows",
                "bars",
                "lens",
                "crate",
                "flag",
              ]),
            })
            .optional(),
        }),
      )
      .min(1),
  })
  .refine(
    (lab) =>
      lab.units.every((unit) =>
        lab.regions.some((region) => region.name === unit.region),
      ),
    { error: "Every unit's region must be listed under regions" },
  );

export type Cell = z.output<typeof cell>;
export type Lesson = z.output<typeof lessonSchema>;
export type Boss = z.output<typeof boss>;
export type Concept = z.output<typeof concept>;
export type Sources = z.output<typeof sources>;
export type Task = z.output<typeof taskSchema>;
export type Lab = z.output<typeof labSchema>;
export type LabUnit = Lab["units"][number];
