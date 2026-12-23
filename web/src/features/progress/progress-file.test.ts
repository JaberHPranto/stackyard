import { expect, it } from "vitest";
import { NEW_UNIT } from "./progress";
import {
  readProgressFile,
  totalStars,
  writeProgressFile,
} from "./progress-file";

const saved = {
  units: {
    "01-entities": {
      ...NEW_UNIT,
      solvedWithHints: 0,
      explained: true,
      reflection: ["Because"],
      replies: ["Good"],
      asides: [{ question: 0, text: "What?", reply: "Think of a shop." }],
      draft: {
        schema: "-- \u09ac\u09be\u0982\u09b2\u09be",
        operations: "SELECT 1;",
      },
    },
  },
  lastUnit: "01-entities",
};
const { name, text } = writeProgressFile(saved, new Date(2026, 11, 3, 12));

it("reads back exactly what it wrote", () => {
  expect(name).toBe("stackyard-progress-2026-12-03.json");
  const result = readProgressFile(text);
  expect(result).toMatchObject({ ok: true, file: saved });
  expect(totalStars(saved.units)).toBe(3);
});

it.each([
  ["not JSON", "hello"],
  ["other JSON", '{"units": {}}'],
  ["a newer version", text.replace('"version": 1', '"version": 99')],
  ["a wrong value", text.replace('"explained": true', '"explained": "yes"')],
  ["a file that was cut short", text.slice(0, -20)],
])("refuses %s", (_, broken) => {
  expect(readProgressFile(broken).ok).toBe(false);
});
