import { expect, it } from "vitest";
import { countStars, NEW_UNIT, starsFor } from "./progress";

it("gives no stars to a unit nobody has opened", () => {
  expect(countStars(undefined)).toBe(0);
  expect(countStars(NEW_UNIT)).toBe(0);
});

it("gives the no-hints star only with a pass", () => {
  expect(starsFor({ ...NEW_UNIT, hintsOpened: 0 }).noHints).toBe(false);
  expect(countStars({ ...NEW_UNIT, solvedWithHints: 0 })).toBe(2);
  expect(countStars({ ...NEW_UNIT, solvedWithHints: 1 })).toBe(1);
});

it("doesn't take the no-hints star back for hints opened later", () => {
  expect(
    starsFor({ ...NEW_UNIT, solvedWithHints: 0, hintsOpened: 3 }).noHints,
  ).toBe(true);
});
