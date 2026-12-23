import { same, type UnitChecks } from "../check";
import { type LabDatabase, listed, text } from "../lab-database";

async function setUp(lab: LabDatabase) {
  for (const name of ["Nadia", "Karim"]) await lab.run("add_student", { name });
  for (const title of ["Joins", "Indexes"]) {
    await lab.run("add_course", { title });
  }
  return {
    nadia: await lab.idOf("student", "name", "Nadia"),
    karim: await lab.idOf("student", "name", "Karim"),
    joins: await lab.idOf("course", "title", "Joins"),
    indexes: await lab.idOf("course", "title", "Indexes"),
  };
}

type Id = string | number | null;
const pair = (student_id: Id, course_id: Id) => ({ student_id, course_id });

export const checks: UnitChecks = {
  "no-double": {
    tried: "Enrolled Nadia in Joins twice in a row",
    expected: "Postgres refuses the second one",
    async run(lab) {
      const { nadia, joins } = await setUp(lab);
      await lab.run("enrol", { ...pair(nadia, joins), goal_weeks: 4 });
      const refused = await lab.isRefused("enrol", {
        ...pair(nadia, joins),
        goal_weeks: 5,
      });
      return refused ? null : "Postgres didn't refuse it";
    },
  },
  "come-back": {
    tried:
      "Enrolled Nadia with a goal of 4 weeks, had her leave, then enrolled her again with 8",
    expected: "One active enrolment, with a goal of 8 weeks",
    async run(lab) {
      const { nadia, joins } = await setUp(lab);
      await lab.run("enrol", { ...pair(nadia, joins), goal_weeks: 4 });
      await lab.run("leave_course", pair(nadia, joins));
      const between = await lab.run("list_active_courses", {
        student_id: nadia,
      });
      if (between.length > 0) return "She was still active after leaving";
      await lab.run("enrol", { ...pair(nadia, joins), goal_weeks: 8 });
      const active = await lab.run("list_active_courses", {
        student_id: nadia,
      });
      const goals = active.map(
        (row) =>
          `course ${text(row, "course_id")}, ${text(row, "goal_weeks")} weeks`,
      );
      return goals.join("; ") === `course ${joins}, 8 weeks`
        ? null
        : `Active: ${goals.join("; ") || "nothing"}`;
    },
  },
  history: {
    tried:
      "Enrolled Nadia with a goal of 4 weeks, had her leave, then enrolled her again with 8",
    expected: "4, 8",
    async run(lab) {
      const { nadia, joins } = await setUp(lab);
      await lab.run("enrol", { ...pair(nadia, joins), goal_weeks: 4 });
      await lab.run("leave_course", pair(nadia, joins));
      await lab.run("enrol", { ...pair(nadia, joins), goal_weeks: 8 });
      const rows = await lab.run("enrolment_history", pair(nadia, joins));
      if (new Set(rows.map((row) => text(row, "id"))).size !== rows.length) {
        return "Two enrolments share an id";
      }
      return same(listed(rows, "goal_weeks"), this.expected);
    },
  },
  "other-course": {
    tried:
      "Enrolled Nadia in two courses and Karim in one of them, then had Nadia leave that one",
    expected: "Nadia keeps her other course, and Karim keeps his",
    async run(lab) {
      const { nadia, karim, joins, indexes } = await setUp(lab);
      for (const link of [
        pair(nadia, joins),
        pair(nadia, indexes),
        pair(karim, joins),
      ]) {
        await lab.run("enrol", { ...link, goal_weeks: 4 });
      }
      await lab.run("leave_course", pair(nadia, joins));
      const active = async (student_id: Id) =>
        listed(
          await lab.run("list_active_courses", { student_id }),
          "course_id",
        );
      const [hers, his] = [await active(nadia), await active(karim)];
      if (hers === "Nothing") return "Nadia left both courses";
      if (hers !== String(indexes)) return "Nadia is still in the one she left";
      return his === String(joins) ? null : "Karim was taken out as well";
    },
  },
  "goal-range": {
    tried: "Enrolled students with goals of 1 and 52 weeks, then 0 and 53",
    expected: "1 and 52 are saved. Postgres refuses 0 and 53",
    async run(lab) {
      const { nadia, karim, joins, indexes } = await setUp(lab);
      await lab.run("enrol", { ...pair(nadia, joins), goal_weeks: 1 });
      await lab.run("enrol", { ...pair(nadia, indexes), goal_weeks: 52 });
      const accepted: number[] = [];
      for (const [course, goal_weeks] of [
        [joins, 0],
        [indexes, 53],
      ] as const) {
        const enrolment = { ...pair(karim, course), goal_weeks };
        if (!(await lab.isRefused("enrol", enrolment))) {
          accepted.push(goal_weeks);
        }
      }
      return accepted.length === 0
        ? null
        : `Postgres accepted ${accepted.join(" and ")}`;
    },
  },
};
