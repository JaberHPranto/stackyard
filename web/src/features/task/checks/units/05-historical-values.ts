import type { UnitChecks } from "../check";
import { type LabDatabase, only, read, text } from "../lab-database";

async function setUp(lab: LabDatabase, price = "40.00") {
  for (const name of ["Nadia", "Karim"]) await lab.run("add_student", { name });
  await lab.run("add_course", { title: "Joins", price });
  return {
    nadia: await lab.idOf("student", "name", "Nadia"),
    karim: await lab.idOf("student", "name", "Karim"),
    course_id: await lab.idOf("course", "title", "Joins"),
  };
}

type Id = string | number | null;

/** What a student's only receipt says they paid. */
async function paid(lab: LabDatabase, student_id: Id) {
  const receipt = only(await lab.run("receipt", { student_id }), "receipt");
  read(receipt, "title");
  return text(receipt, "price_paid");
}

const samePrice = (got: string, expected: string) =>
  Number(got) === Number(expected) ? null : got;

export const checks: UnitChecks = {
  "price-kept": {
    tried: "Nadia enrolled at 40.00, then the price went up to 55.00",
    expected: "40.00",
    async run(lab) {
      const { nadia, course_id } = await setUp(lab);
      await lab.run("enrol", { student_id: nadia, course_id });
      await lab.run("change_price", { course_id, price: "55.00" });
      return samePrice(await paid(lab, nadia), this.expected);
    },
  },
  "new-price": {
    tried: "The price went from 40.00 to 55.00, then Karim enrolled",
    expected: "55.00",
    async run(lab) {
      const { karim, course_id } = await setUp(lab);
      await lab.run("change_price", { course_id, price: "55.00" });
      await lab.run("enrol", { student_id: karim, course_id });
      return samePrice(await paid(lab, karim), this.expected);
    },
  },
  free: {
    tried: "Added a course priced 0.00, then Nadia enrolled",
    expected: "0.00",
    async run(lab) {
      const { nadia, course_id } = await setUp(lab, "0.00");
      await lab.run("enrol", { student_id: nadia, course_id });
      return samePrice(await paid(lab, nadia), this.expected);
    },
  },
  "no-negative": {
    tried: "Added a course priced -5.00, then changed a real price to -1.00",
    expected: "Postgres refuses both",
    async run(lab) {
      const { course_id } = await setUp(lab);
      await lab.run("change_price", { course_id, price: "45.00" });
      if (
        !(await lab.isRefused("add_course", { title: "Bad", price: "-5.00" }))
      ) {
        return "The new course was saved";
      }
      return (await lab.isRefused("change_price", {
        course_id,
        price: "-1.00",
      }))
        ? null
        : "The price changed to -1.00";
    },
  },
  "keep-sold": {
    tried: "Deleted a course nobody bought, then one Nadia bought",
    expected: "Only the first is deleted",
    async run(lab) {
      const { nadia, course_id } = await setUp(lab);
      await lab.run("add_course", { title: "Unsold", price: "10.00" });
      const unsold = await lab.idOf("course", "title", "Unsold");
      await lab.run("enrol", { student_id: nadia, course_id });
      await lab.run("delete_course", { course_id: unsold });
      const titles = async () =>
        (await lab.query("SELECT title FROM course")).map((row) => row.title);
      if ((await titles()).includes("Unsold")) {
        return "The course nobody bought is still there";
      }
      await lab.isRefused("delete_course", { course_id });
      if (!(await titles()).includes("Joins")) {
        return "The course Nadia bought was deleted";
      }
      // "Impossible" also means for someone who skips the operation.
      await lab.tryDelete("course", course_id);
      return (await titles()).includes("Joins")
        ? null
        : "delete_course kept it, but a plain DELETE FROM course still removes it";
    },
  },
};
