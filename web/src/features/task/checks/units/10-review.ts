import { same, type UnitChecks } from "../check";
import {
  CheckStopped,
  type LabDatabase,
  only,
  type Row,
  read,
  text,
} from "../lab-database";

const TEN = "2027-01-10 10:00:00+00";
const ELEVEN = "2027-01-10 11:00:00+00";

async function addMember(lab: LabDatabase, name: string) {
  const email = `${name.toLowerCase()}@example.com`;
  await lab.run("add_member", { name, email });
  return text(
    only(await lab.run("find_member", { email }), "find_member"),
    "id",
  );
}

async function addCourt(lab: LabDatabase, name: string, price: string) {
  await lab.run("add_court", { name, price });
  const courts = await lab.run("list_courts");
  const court = courts.find((row) => text(row, "name") === name);
  if (!court) throw new CheckStopped(`list_courts didn't return ${name}.`);
  return text(court, "id");
}

async function setUp(lab: LabDatabase) {
  return {
    nadia: await addMember(lab, "Nadia"),
    karim: await addMember(lab, "Karim"),
    east: await addCourt(lab, "East", "10.00"),
    west: await addCourt(lab, "West", "12.50"),
  };
}

const book = (
  member_id: string,
  court_id: string,
  starts_at: string,
): Record<string, string> => ({ member_id, court_id, starts_at });

const bookings = (lab: LabDatabase, member_id: string) =>
  lab.run("member_bookings", { member_id });

const isCancelled = (row: Row) => read(row, "cancelled") === true;

/** Such as "East 10:00". Works with or without a time zone. */
const slot = (row: Row) =>
  `${text(row, "court")} ${text(row, "starts_at").slice(11, 16)}`;

export const checks: UnitChecks = {
  "one-email": {
    tried: "Added Nadia, then Karim with Nadia's email",
    expected: "Postgres refuses the second one",
    async run(lab) {
      await addMember(lab, "Nadia");
      const refused = await lab.isRefused("add_member", {
        name: "Karim",
        email: "nadia@example.com",
      });
      return refused ? null : "Postgres didn't refuse it";
    },
  },
  "double-booking": {
    tried:
      "Nadia booked East at 10:00. Karim tried East at 10:00, West at 10:00 and East at 11:00",
    expected: "Only his first try is refused",
    async run(lab) {
      const { nadia, karim, east, west } = await setUp(lab);
      await lab.run("book", book(nadia, east, TEN));
      if (!(await lab.isRefused("book", book(karim, east, TEN)))) {
        return "Postgres didn't refuse the double booking";
      }
      await lab.run("book", book(karim, west, TEN));
      await lab.run("book", book(karim, east, ELEVEN));
      return null;
    },
  },
  "on-the-hour": {
    tried: "Booked East at 10:00, then West at 10:30",
    expected: "Postgres refuses the second one",
    async run(lab) {
      const { nadia, east, west } = await setUp(lab);
      await lab.run("book", book(nadia, east, TEN));
      const late = book(nadia, west, "2027-01-10 10:30:00+00");
      return (await lab.isRefused("book", late))
        ? null
        : "Postgres didn't refuse it";
    },
  },
  "real-member": {
    tried: "Booked for a member who doesn't exist, then a court that doesn't",
    expected: "Neither one is booked",
    async run(lab) {
      const { nadia, east } = await setUp(lab);
      // Copying the price from court inserts nothing when there's no such
      // court, so an error isn't the only right answer to the second one.
      const stranger = "999999";
      if (!(await lab.isRefused("book", book(stranger, east, TEN)))) {
        return "The unknown member got a booking";
      }
      await lab.isRefused("book", book(nadia, stranger, ELEVEN));
      return (await bookings(lab, nadia)).length === 0
        ? null
        : "The unknown court was booked";
    },
  },
  cancel: {
    tried: "Nadia booked East at 10:00 and cancelled. Then Karim booked it",
    expected: "Karim has it, and Nadia still sees her cancelled booking",
    async run(lab) {
      const { nadia, karim, east } = await setUp(lab);
      await lab.run("book", book(nadia, east, TEN));
      const hers = only(await bookings(lab, nadia), "member_bookings");
      if (isCancelled(hers)) return "Her new booking was already cancelled";
      await lab.run("cancel_booking", { booking_id: text(hers, "id") });
      await lab.run("book", book(karim, east, TEN));
      const old = await bookings(lab, nadia);
      if (old.length === 0) return "Nadia's cancelled booking is gone";
      if (!old.every(isCancelled)) return "Nadia's booking isn't cancelled";
      const his = only(await bookings(lab, karim), "member_bookings");
      return isCancelled(his) ? "Karim's booking is cancelled too" : null;
    },
  },
  "price-kept": {
    tried:
      "Nadia booked East at 10.00. The price went up to 15.00, and Karim booked",
    expected: "Nadia 10.00, Karim 15.00",
    async run(lab) {
      const { nadia, karim, east } = await setUp(lab);
      await lab.run("book", book(nadia, east, TEN));
      await lab.run("change_price", { court_id: east, price: "15.00" });
      await lab.run("book", book(karim, east, ELEVEN));
      const paid = async (member: string) =>
        Number(
          text(
            only(await bookings(lab, member), "member_bookings"),
            "price_paid",
          ),
        ).toFixed(2);
      return same(
        `Nadia ${await paid(nadia)}, Karim ${await paid(karim)}`,
        this.expected,
      );
    },
  },
  "newest-first": {
    tried:
      "Nadia booked East at 11:00, then West at 10:00. Karim booked West too",
    expected: "East 11:00, West 10:00",
    async run(lab) {
      const { nadia, karim, east, west } = await setUp(lab);
      await lab.run("book", book(nadia, east, ELEVEN));
      await lab.run("book", book(nadia, west, TEN));
      await lab.run("book", book(karim, west, ELEVEN));
      const got = (await bookings(lab, nadia)).map(slot).join(", ");
      return same(got || "Nothing", this.expected);
    },
  },
  report: {
    tried:
      "East had two bookings at 10.00, West had one at 12.50 and one cancelled, North had none. Then East's price went up",
    expected: "East 2 h, 20.00; West 1 h, 12.50; North 0 h, 0.00",
    async run(lab) {
      // Added first, so the right order can't come out by accident.
      await addCourt(lab, "North", "9.00");
      const { nadia, karim, east, west } = await setUp(lab);
      await lab.run("book", book(karim, west, TEN));
      const [first] = await bookings(lab, karim);
      if (!first) return "member_bookings returned nothing";
      await lab.run("cancel_booking", { booking_id: text(first, "id") });
      await lab.run("book", book(nadia, west, ELEVEN));
      await lab.run("book", book(nadia, east, TEN));
      await lab.run("book", book(karim, east, ELEVEN));
      await lab.run("change_price", { court_id: east, price: "99.00" });
      const rows = await lab.run("court_report");
      if (rows.some((row) => read(row, "earned") === null)) {
        return "earned is NULL for a court with no bookings";
      }
      const got = rows.map(
        (row) =>
          `${text(row, "court")} ${text(row, "hours")} h, ${Number(text(row, "earned")).toFixed(2)}`,
      );
      return same(got.join("; ") || "Nothing", this.expected);
    },
  },
};
