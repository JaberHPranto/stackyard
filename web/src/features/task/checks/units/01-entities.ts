import type { UnitChecks } from "../check";
import { same } from "../check";
import { type LabDatabase, listed, only, read, text } from "../lab-database";

const addStudent = (lab: LabDatabase, name: string | null, email: string) =>
  lab.run("add_student", { name, email, joined_on: "2026-01-15" });

const findStudent = async (lab: LabDatabase, email: string) =>
  only(await lab.run("find_student", { email }), "find_student");

export const checks: UnitChecks = {
  "find-student": {
    tried:
      "Added Nadia and Karim, then looked up nadia@example.com. Nadia joined on 2026-01-15",
    expected: "Nadia, 2026-01-15",
    async run(lab) {
      await addStudent(lab, "Nadia", "nadia@example.com");
      await addStudent(lab, "Karim", "karim@example.com");
      const student = await findStudent(lab, "nadia@example.com");
      read(student, "id");
      const joined = text(student, "joined_on").slice(0, 10);
      return same(`${text(student, "name")}, ${joined}`, this.expected);
    },
  },
  "same-name": {
    tried:
      "Added two students called Nadia, then changed the first one's email",
    expected: "Only the first Nadia has the new email",
    async run(lab) {
      await addStudent(lab, "Nadia", "nadia@example.com");
      await addStudent(lab, "Nadia", "nadia.two@example.com");
      const first = text(await findStudent(lab, "nadia@example.com"), "id");
      const second = text(
        await findStudent(lab, "nadia.two@example.com"),
        "id",
      );
      if (first === second) return "Both students have the same id";
      await lab.run("change_student_email", {
        student_id: first,
        email: "new@example.com",
      });
      const changed = await lab.run("find_student", {
        email: "new@example.com",
      });
      const other = await lab.run("find_student", {
        email: "nadia.two@example.com",
      });
      if (changed.length === 0) return "Nobody has the new email";
      if (changed.length > 1) return "Both of them have the new email";
      if (listed(changed, "id") !== first) return "The wrong Nadia changed";
      return other.length === 1 ? null : "The second Nadia's email changed too";
    },
  },
  "no-bio": {
    tried: "Added Rafi with a bio, then Mitu with no bio",
    expected: "Both are saved",
    async run(lab) {
      await lab.run("add_instructor", { name: "Rafi", bio: "Teaches SQL" });
      await lab.run("add_instructor", { name: "Mitu", bio: null });
      return null;
    },
  },
  "no-name": {
    tried: "Added Nadia, then a student with an email but no name",
    expected: "Postgres refuses the second one",
    async run(lab) {
      await addStudent(lab, "Nadia", "nadia@example.com");
      const refused = await lab.isRefused("add_student", {
        name: null,
        email: "nobody@example.com",
        joined_on: "2026-01-15",
      });
      return refused ? null : "It was saved without a name";
    },
  },
  "exact-price": {
    tried: "Added a course priced 19.99, then listed the courses",
    expected: "19.99",
    async run(lab) {
      await lab.run("add_course", { title: "Joins", price: "19.99" });
      const course = only(await lab.run("list_courses"), "list_courses");
      read(course, "id");
      read(course, "title");
      return same(text(course, "price"), this.expected);
    },
  },
};
