import { same, type UnitChecks } from "../check";
import { type LabDatabase, listed } from "../lab-database";

/** The starter has these tables, but no operations to fill them. */
async function setUp(lab: LabDatabase) {
  await lab.query("INSERT INTO course (title) VALUES ('Databases')");
  await lab.query("INSERT INTO instructor (name) VALUES ('Rafi'), ('Mitu')");
  return {
    course_id: await lab.idOf("course", "title", "Databases"),
    rafi: await lab.idOf("instructor", "name", "Rafi"),
    mitu: await lab.idOf("instructor", "name", "Mitu"),
  };
}

export const checks: UnitChecks = {
  "chosen-order": {
    tried: "Added Rafi at position 2, then Mitu at position 1",
    expected: "Mitu, Rafi",
    async run(lab) {
      const { course_id, rafi, mitu } = await setUp(lab);
      await lab.run("add_instructor", {
        course_id,
        instructor_id: rafi,
        position: 2,
      });
      await lab.run("add_instructor", {
        course_id,
        instructor_id: mitu,
        position: 1,
      });
      const rows = await lab.run("list_course_instructors", { course_id });
      return same(listed(rows, "name"), this.expected);
    },
  },
  "no-duplicates": {
    tried: "Added Rafi at position 1, then Rafi again at position 2",
    expected: "Postgres refuses the second one",
    async run(lab) {
      const { course_id, rafi } = await setUp(lab);
      const link = { course_id, instructor_id: rafi };
      await lab.run("add_instructor", { ...link, position: 1 });
      return (await lab.isRefused("add_instructor", { ...link, position: 2 }))
        ? null
        : "Postgres didn't refuse it";
    },
  },
  "unknown-instructor": {
    tried: "Added Rafi, then instructor 9999, who doesn't exist",
    expected: "Postgres refuses the second one",
    async run(lab) {
      const { course_id, rafi } = await setUp(lab);
      await lab.run("add_instructor", {
        course_id,
        instructor_id: rafi,
        position: 1,
      });
      const refused = await lab.isRefused("add_instructor", {
        course_id,
        instructor_id: 9999,
        position: 2,
      });
      return refused ? null : "Postgres didn't refuse it";
    },
  },
  "no-orphans": {
    tried: "Added Rafi to a course, then deleted the course",
    expected: "The course and its link are gone",
    async run(lab) {
      const { course_id, rafi } = await setUp(lab);
      await lab.run("add_instructor", {
        course_id,
        instructor_id: rafi,
        position: 1,
      });
      await lab.tryDelete("course", course_id);
      if ((await lab.query("SELECT 1 FROM course")).length > 0) {
        return "The link stopped the course from being deleted";
      }
      const left = await lab.countRowsOutside(["course", "instructor"]);
      return left === 0 ? null : "The link is still there";
    },
  },
  "uses-index": {
    tried: "Listed Rafi's courses, then looked for an index that finds them",
    expected: "An index that starts with the instructor",
    async run(lab) {
      const { course_id, rafi } = await setUp(lab);
      const link = { course_id, instructor_id: rafi };
      await lab.run("add_instructor", { ...link, position: 1 });
      const courses = await lab.run("list_instructor_courses", {
        instructor_id: rafi,
      });
      if (listed(courses, "title") !== "Databases") {
        return `Rafi's courses: ${listed(courses, "title")}`;
      }
      // With so few rows Postgres rightly reads the whole table, so a query
      // plan would say nothing. Look for the index itself.
      const indexes = await lab.query(`
        SELECT 1
        FROM pg_constraint fk
        JOIN pg_index i ON i.indrelid = fk.conrelid
        WHERE fk.contype = 'f'
          AND fk.confrelid = 'instructor'::regclass
          AND i.indkey[0] = fk.conkey[1]
          AND i.indpred IS NULL
      `);
      return indexes.length > 0
        ? null
        : "No index starts with a column that references instructor";
    },
  },
};
