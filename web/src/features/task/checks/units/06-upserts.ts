import { same, type UnitChecks } from "../check";
import { type LabDatabase, only, read, text } from "../lab-database";

async function setUp(lab: LabDatabase) {
  await lab.run("add_student", { name: "Nadia" });
  await lab.run("add_lesson", { title: "Joins" });
  return {
    student_id: await lab.idOf("student", "name", "Nadia"),
    lesson_id: await lab.idOf("lesson", "title", "Joins"),
  };
}

type Place = Awaited<ReturnType<typeof setUp>>;

const progress = async (lab: LabDatabase, place: Place) =>
  only(await lab.run("get_progress", place), "get_progress");

const describe = (completed: unknown) => `completed is ${completed}`;

export const checks: UnitChecks = {
  "first-save": {
    tried: "Saved Nadia's place at 10 seconds",
    expected: "10 seconds, not completed",
    async run(lab) {
      const place = await setUp(lab);
      await lab.run("save_progress", { ...place, seconds: 10 });
      const row = await progress(lab, place);
      const done = read(row, "completed") === true;
      return same(
        `${text(row, "seconds")} seconds, ${done ? "completed" : "not completed"}`,
        this.expected,
      );
    },
  },
  "one-row": {
    tried: "Saved Nadia's place at 10 seconds, then at 90",
    expected: "One row, at 90 seconds",
    async run(lab) {
      const place = await setUp(lab);
      await lab.run("save_progress", { ...place, seconds: 10 });
      await lab.run("save_progress", { ...place, seconds: 90 });
      const seconds = text(await progress(lab, place), "seconds");
      if (seconds !== "90") return `${seconds} seconds`;
      const rows = await lab.countRowsOutside(["student", "lesson"]);
      return rows === 1 ? null : `${rows} rows for one lesson`;
    },
  },
  rewatch: {
    tried: "Completed the lesson, then saved a place at 30 seconds",
    expected: describe(true),
    async run(lab) {
      const place = await setUp(lab);
      await lab.run("save_progress", { ...place, seconds: 90 });
      await lab.run("complete_lesson", place);
      await lab.run("save_progress", { ...place, seconds: 30 });
      const row = await progress(lab, place);
      if (text(row, "seconds") !== "30") {
        return `The new place wasn't saved. It's still ${text(row, "seconds")}`;
      }
      return same(describe(read(row, "completed")), this.expected);
    },
  },
  "skip-ahead": {
    tried: "Completed a lesson that Nadia never watched",
    expected: describe(true),
    async run(lab) {
      const place = await setUp(lab);
      await lab.run("complete_lesson", place);
      const row = await progress(lab, place);
      return same(describe(read(row, "completed")), this.expected);
    },
  },
  "keeps-place": {
    tried: "Saved a place at 90 seconds, then completed the lesson",
    expected: "90 seconds",
    async run(lab) {
      const place = await setUp(lab);
      await lab.run("save_progress", { ...place, seconds: 90 });
      await lab.run("complete_lesson", place);
      const row = await progress(lab, place);
      return same(`${text(row, "seconds")} seconds`, this.expected);
    },
  },
};
