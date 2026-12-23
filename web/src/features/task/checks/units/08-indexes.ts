import { type Suite, same } from "../check";
import { type LabDatabase, listed, only, text } from "../lab-database";

const STUDENTS = 20_000;
/** Only these have watched anything: 100 lessons each, 200,000 rows in all. */
const WATCHING = 2_000;
const STUDENT = { student_id: 42 };

const LESSON_PAGES = 60;
const EMAIL_PAGES = 10;

async function fill(lab: LabDatabase) {
  await lab.query(`
    INSERT INTO student (name, email)
    SELECT 'Student ' || n, 'Student' || n || '@Example.com'
    FROM generate_series(1, ${STUDENTS}) AS n`);
  await lab.query(`
    INSERT INTO lesson (title)
    SELECT 'Lesson ' || n FROM generate_series(1, ${WATCHING}) AS n`);
  // One student's rows are spread through the table, as they are in real life.
  await lab.query(`
    INSERT INTO lesson_progress (student_id, lesson_id, seconds, updated_at)
    SELECT 1 + n % ${WATCHING},
           1 + (n / ${WATCHING} * 20 + n % ${WATCHING}) % ${WATCHING},
           n % 600,
           timestamptz '2026-01-01' + n * interval '1 minute'
    FROM generate_series(0, 199999) AS n`);
  await lab.settle();
}

const pages = (count: number) => `${count.toLocaleString("en")} pages`;

export const suite: Suite = {
  fill,
  bossScore: (lab) => lab.pagesRead("recent_lessons", STUDENT),
  checks: {
    "right-lessons": {
      tried: "Asked for the 10 latest lessons of a student who watched 100",
      expected: "10 lessons, newest first",
      async run(lab) {
        const rows = await lab.run("recent_lessons", STUDENT);
        const right = await lab.query(
          `SELECT l.title, p.updated_at
           FROM lesson_progress p JOIN lesson l ON l.id = p.lesson_id
           WHERE p.student_id = $1 ORDER BY p.updated_at DESC LIMIT 10`,
          [STUDENT.student_id],
        );
        if (listed(rows, "updated_at") === listed(right, "updated_at")) {
          return same(listed(rows, "title"), listed(right, "title"));
        }
        return rows.length === 10
          ? "10 lessons, but not the latest ones in order"
          : `${rows.length} lessons`;
      },
    },
    "any-case": {
      tried: "Saved Student7@Example.com, then looked up STUDENT7@example.COM",
      expected: "Student 7",
      async run(lab) {
        const student = only(
          await lab.run("find_student", { email: "STUDENT7@example.COM" }),
          "find_student",
        );
        text(student, "id");
        return same(text(student, "name"), this.expected);
      },
    },
    "fast-lessons": {
      tried: "Measured recent_lessons, with 200,000 rows of progress",
      expected: `${LESSON_PAGES} pages or fewer`,
      async run(lab) {
        const count = await lab.pagesRead("recent_lessons", STUDENT);
        return count <= LESSON_PAGES ? null : pages(count);
      },
    },
    "fast-email": {
      tried: "Measured find_student, with 20,000 students",
      expected: `${EMAIL_PAGES} pages or fewer`,
      async run(lab) {
        const count = await lab.pagesRead("find_student", {
          email: "STUDENT7@example.COM",
        });
        return count <= EMAIL_PAGES ? null : pages(count);
      },
    },
    "few-indexes": {
      tried: "Counted the indexes on lesson_progress, with its primary key",
      expected: "2 or fewer",
      async run(lab) {
        const indexes = await lab.query(
          "SELECT 1 FROM pg_index WHERE indrelid = 'lesson_progress'::regclass",
        );
        return indexes.length <= 2 ? null : String(indexes.length);
      },
    },
  },
};
