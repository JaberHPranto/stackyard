import { type Suite, same } from "../check";
import { type LabDatabase, only, text } from "../lab-database";

const PLAYERS = 2_000;

type Update = {
  student_id: number;
  lesson_id: number;
  seconds: number;
  /** Seconds past ten o'clock. */
  at: number;
};

const sentAt = (at: number) =>
  `2026-12-01 10:00:${String(at).padStart(2, "0")}+00`;

const saveBatch = (lab: LabDatabase, updates: Update[]) =>
  lab.run("save_batch", {
    updates: JSON.stringify(
      updates.map(({ at, ...update }) => ({ ...update, sent_at: sentAt(at) })),
    ),
  });

async function setUp(lab: LabDatabase, students = 3) {
  await lab.query(`
    INSERT INTO student (name)
    SELECT 'Student ' || n FROM generate_series(1, ${students}) AS n`);
  await lab.query("INSERT INTO lesson (title) VALUES ('Joins'), ('Indexes')");
}

async function place(lab: LabDatabase, student_id: number, lesson_id = 1) {
  const rows = await lab.run("get_progress", { student_id, lesson_id });
  return rows.length === 0
    ? "nothing"
    : text(only(rows, "get_progress"), "seconds");
}

const oneSecond = Array.from({ length: PLAYERS }, (_, index) => ({
  student_id: index + 1,
  lesson_id: 1 + (index % 2),
  seconds: index % 600,
  at: 1,
}));

async function savedIds(lab: LabDatabase) {
  const rows = await lab.query("SELECT student_id FROM progress");
  return new Set(rows.map((row) => Number(row.student_id)));
}

export const suite: Suite = {
  /**
   * Sends one second of updates the new way. Whatever that doesn't save goes
   * the old way, one at a time, because the players still need their places.
   */
  async bossScore(lab) {
    await lab.query("TRUNCATE progress, student, lesson RESTART IDENTITY");
    await setUp(lab, PLAYERS);
    const before = await lab.commitCount();
    await saveBatch(lab, oneSecond).catch(() => {});
    const saved = await savedIds(lab);
    for (const { at, ...update } of oneSecond) {
      if (!saved.has(update.student_id)) {
        await lab.run("save_progress", { ...update, sent_at: sentAt(at) });
      }
    }
    return (await lab.commitCount()) - before;
  },
  checks: {
    "saves-all": {
      tried: "Sent one list with places for 2,000 students",
      expected: "All 2,000 are saved",
      async run(lab) {
        await setUp(lab, PLAYERS);
        await saveBatch(lab, oneSecond);
        const saved = (await savedIds(lab)).size;
        if (saved !== PLAYERS) return `${saved.toLocaleString("en")} saved`;
        const got = await place(lab, 91, 1);
        return got === "90"
          ? null
          : `Student 91 is at ${got} seconds, and should be at 90`;
      },
    },
    "same-lesson": {
      tried:
        "One list had Student 1 at 40 seconds, then 55, then 20. The 55 was sent last",
      expected: "55",
      async run(lab) {
        await setUp(lab);
        await saveBatch(lab, [
          { student_id: 1, lesson_id: 1, seconds: 40, at: 1 },
          { student_id: 1, lesson_id: 1, seconds: 55, at: 3 },
          { student_id: 1, lesson_id: 1, seconds: 20, at: 2 },
          { student_id: 1, lesson_id: 2, seconds: 5, at: 1 },
        ]);
        const other = await place(lab, 1, 2);
        if (other !== "5") return `Their other lesson is at ${other}, not 5`;
        return same(await place(lab, 1), this.expected);
      },
    },
    "late-list": {
      tried:
        "Saved 30 seconds, then 90. Then a list arrived late, with 60 from in between",
      expected: "90",
      async run(lab) {
        await setUp(lab);
        const update = { student_id: 1, lesson_id: 1 };
        await saveBatch(lab, [{ ...update, seconds: 30, at: 1 }]);
        await saveBatch(lab, [{ ...update, seconds: 90, at: 9 }]);
        await saveBatch(lab, [{ ...update, seconds: 60, at: 5 }]);
        return same(await place(lab, 1), this.expected);
      },
    },
    "deleted-student": {
      tried: "Sent places for Student 1, a deleted student, and Student 2",
      expected: "Students 1 and 2 are saved",
      async run(lab) {
        await setUp(lab);
        await saveBatch(lab, [
          { student_id: 1, lesson_id: 1, seconds: 10, at: 1 },
          { student_id: 9999, lesson_id: 1, seconds: 20, at: 1 },
          { student_id: 2, lesson_id: 1, seconds: 30, at: 1 },
        ]);
        const saved = [...(await savedIds(lab))].sort((a, b) => a - b);
        return saved.join() === "1,2"
          ? null
          : `Saved: ${saved.join(", ") || "nobody"}`;
      },
    },
    "cheap-saves": {
      tried:
        "Looked for indexes on seconds or sent_at, which change on every save",
      expected: "None",
      async run(lab) {
        const indexes = await lab.query(`
          SELECT DISTINCT i.indexrelid::regclass::text AS name
          FROM pg_index i
          JOIN pg_attribute a ON a.attrelid = i.indexrelid
          WHERE i.indrelid = 'progress'::regclass
            AND pg_get_indexdef(i.indexrelid) ~ '\\m(seconds|sent_at)\\M'`);
        return indexes.length === 0
          ? null
          : indexes.map((index) => index.name).join(", ");
      },
    },
  },
};
