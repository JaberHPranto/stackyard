import { same, type UnitChecks } from "../check";
import { type LabDatabase, type Row, text } from "../lab-database";

type Id = string | number | null;

async function addStudent(lab: LabDatabase, name: string) {
  await lab.run("add_student", { name });
  return lab.idOf("student", "name", name);
}

/** Adds a course and returns its id, with the ids of its lessons. */
async function addCourse(lab: LabDatabase, title: string, lessons: number) {
  await lab.run("add_course", { title });
  const course_id = await lab.idOf("course", "title", title);
  const lessonIds: Id[] = [];
  for (let n = 1; n <= lessons; n++) {
    const lesson = `${title} ${n}`;
    await lab.run("add_lesson", { course_id, title: lesson });
    lessonIds.push(await lab.idOf("lesson", "title", lesson));
  }
  return { course_id, lessonIds };
}

const whole = (row: Row, column: string) =>
  Math.round(Number(text(row, column)));

const describe = (rows: Row[]) =>
  rows
    .map(
      (row) =>
        `${text(row, "title")}: ${text(row, "completed")} of ${text(row, "lessons")}, ${whole(row, "percent")}%`,
    )
    .join("; ") || "No courses";

export const checks: UnitChecks = {
  percent: {
    tried: "Nadia completed 1 of the 3 lessons in Joins",
    expected: "Joins: 1 of 3, 33%",
    async run(lab) {
      const student_id = await addStudent(lab, "Nadia");
      const { course_id, lessonIds } = await addCourse(lab, "Joins", 3);
      await lab.run("enrol", { student_id, course_id });
      await lab.run("complete_lesson", {
        student_id,
        lesson_id: lessonIds[0] ?? null,
      });
      return same(
        describe(await lab.run("my_courses", { student_id })),
        this.expected,
      );
    },
  },
  "not-started": {
    tried:
      "Enrolled Nadia in Joins, with 3 lessons, then opened My courses. She isn't in Indexes",
    expected: "Joins: 0 of 3, 0%",
    async run(lab) {
      const student_id = await addStudent(lab, "Nadia");
      const { course_id } = await addCourse(lab, "Joins", 3);
      await addCourse(lab, "Indexes", 1);
      await lab.run("enrol", { student_id, course_id });
      return same(
        describe(await lab.run("my_courses", { student_id })),
        this.expected,
      );
    },
  },
  "only-mine": {
    tried: "Nadia completed 1 of 2 lessons, and Karim completed both",
    expected: "Joins: 1 of 2, 50%",
    async run(lab) {
      const nadia = await addStudent(lab, "Nadia");
      const karim = await addStudent(lab, "Karim");
      const { course_id, lessonIds } = await addCourse(lab, "Joins", 2);
      for (const student_id of [nadia, karim]) {
        await lab.run("enrol", { student_id, course_id });
      }
      const [first = null, second = null] = lessonIds;
      for (const [student_id, lesson_id] of [
        [nadia, first],
        [karim, first],
        [karim, second],
      ] as const) {
        await lab.run("complete_lesson", { student_id, lesson_id });
      }
      return same(
        describe(await lab.run("my_courses", { student_id: nadia })),
        this.expected,
      );
    },
  },
  "no-lessons": {
    tried: "Enrolled Nadia in Drafts, a course with no lessons yet",
    expected: "Drafts: 0 of 0, 0%",
    async run(lab) {
      const student_id = await addStudent(lab, "Nadia");
      const { course_id } = await addCourse(lab, "Drafts", 0);
      await lab.run("enrol", { student_id, course_id });
      const rows = await lab.run("my_courses", { student_id });
      if (rows.some((row) => row.percent === null)) return "percent is NULL";
      return same(describe(rows), this.expected);
    },
  },
  "empty-course": {
    tried:
      "Added three courses. Joins has 2 students, Indexes has 1, Drafts has none",
    expected: "Joins 2, Indexes 1, Drafts 0",
    async run(lab) {
      const nadia = await addStudent(lab, "Nadia");
      const karim = await addStudent(lab, "Karim");
      // Added in this order so the right answer can't come out by accident.
      await addCourse(lab, "Drafts", 0);
      const indexes = await addCourse(lab, "Indexes", 1);
      const joins = await addCourse(lab, "Joins", 1);
      for (const [student_id, { course_id }] of [
        [nadia, joins],
        [karim, joins],
        [nadia, indexes],
      ] as const) {
        await lab.run("enrol", { student_id, course_id });
      }
      const rows = await lab.run("course_popularity");
      const got = rows
        .map((row) => `${text(row, "title")} ${text(row, "students")}`)
        .join(", ");
      return same(got || "Nothing", this.expected);
    },
  },
};
