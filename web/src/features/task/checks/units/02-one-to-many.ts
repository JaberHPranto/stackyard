import { same, type UnitChecks } from "../check";
import { type LabDatabase, listed, text } from "../lab-database";

async function addCourse(lab: LabDatabase, title: string) {
  await lab.run("add_course", { title });
  return lab.idOf("course", "title", title);
}

async function addModule(
  lab: LabDatabase,
  course_id: string | number | null,
  title: string,
) {
  await lab.run("add_module", { course_id, title, position: 1 });
  const rows = await lab.run("list_modules", { course_id });
  const row = rows.find((module) => text(module, "title") === title);
  return row ? text(row, "id") : null;
}

const MISSING = "list_modules didn't return the module that was just added";

export const checks: UnitChecks = {
  "lesson-order": {
    tried: "Added Indexes at position 2, then Joins at position 1",
    expected: "Joins, Indexes",
    async run(lab) {
      const course = await addCourse(lab, "Databases");
      const module_id = await addModule(lab, course, "Queries");
      if (!module_id) return MISSING;
      await lab.run("add_lesson", { module_id, title: "Indexes", position: 2 });
      await lab.run("add_lesson", { module_id, title: "Joins", position: 1 });
      const lessons = await lab.run("list_lessons", { module_id });
      return same(listed(lessons, "title"), this.expected);
    },
  },
  "own-positions": {
    tried: "Added a module at position 1 to each of two courses",
    expected: "Each course has its own first module",
    async run(lab) {
      const first = await addCourse(lab, "Databases");
      const second = await addCourse(lab, "Networks");
      await addModule(lab, first, "Queries");
      await addModule(lab, second, "Sockets");
      const got = [
        listed(await lab.run("list_modules", { course_id: first }), "title"),
        listed(await lab.run("list_modules", { course_id: second }), "title"),
      ].join(" and ");
      return same(got, "Queries and Sockets");
    },
  },
  "taken-spot": {
    tried: "Added Joins at position 1, then Indexes at position 1 as well",
    expected: "Postgres refuses the second one",
    async run(lab) {
      const course = await addCourse(lab, "Databases");
      const module_id = await addModule(lab, course, "Queries");
      if (!module_id) return MISSING;
      await lab.run("add_lesson", { module_id, title: "Joins", position: 1 });
      const refused = await lab.isRefused("add_lesson", {
        module_id,
        title: "Indexes",
        position: 1,
      });
      return refused ? null : "Postgres didn't refuse it";
    },
  },
  "unknown-module": {
    tried: "Added a lesson to a real module, then one to module 9999",
    expected: "Postgres refuses the second one",
    async run(lab) {
      const course = await addCourse(lab, "Databases");
      const module_id = await addModule(lab, course, "Queries");
      if (!module_id) return MISSING;
      await lab.run("add_lesson", { module_id, title: "Joins", position: 1 });
      const refused = await lab.isRefused("add_lesson", {
        module_id: 9999,
        title: "Lost",
        position: 1,
      });
      return refused ? null : "Postgres didn't refuse it";
    },
  },
  "delete-all": {
    tried:
      "Added two courses with a module and a lesson each, deleted the first",
    expected: "Everything in the first is gone, and the second is untouched",
    async run(lab) {
      const first = await addCourse(lab, "Databases");
      const second = await addCourse(lab, "Networks");
      const gone = await addModule(lab, first, "Queries");
      const kept = await addModule(lab, second, "Sockets");
      if (!gone || !kept) return MISSING;
      for (const module_id of [gone, kept]) {
        await lab.run("add_lesson", { module_id, title: "Intro", position: 1 });
      }
      await lab.run("delete_course", { course_id: first });
      const courses = listed(await lab.run("list_courses"), "title");
      if (courses !== "Networks") return `The courses left are: ${courses}`;
      const count = async (module_id: string) =>
        (await lab.run("list_lessons", { module_id })).length;
      const modules = (course_id: typeof first) =>
        lab.run("list_modules", { course_id });
      if ((await modules(first)).length > 0) return "Its module is still there";
      if ((await count(gone)) > 0) return "Its lesson is still there";
      if ((await modules(second)).length !== 1 || (await count(kept)) !== 1) {
        return "The second course lost its module or lesson too";
      }
      return null;
    },
  },
};
