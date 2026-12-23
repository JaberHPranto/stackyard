import { describe, expect, it } from "vitest";
import { OperationsError, parseOperations, toStatements } from "./operations";

describe("toStatements", () => {
  it("numbers every use of a name", () => {
    expect(toStatements("SELECT :a, :b, :a")).toEqual([
      { sql: "SELECT $1, $2, $3", params: ["a", "b", "a"] },
    ]);
  });

  it("leaves casts, strings and quoted names alone", () => {
    const sql = `SELECT now()::text, 'a :b; it''s', ":c", $x$ :d; $x$`;
    expect(toStatements(sql)).toEqual([{ sql, params: [] }]);
  });

  it("finds a name that is also cast", () => {
    expect(toStatements("SELECT :price::numeric")).toEqual([
      { sql: "SELECT $1::numeric", params: ["price"] },
    ]);
  });

  it("splits statements and ignores comments", () => {
    const sql = "-- uses :a; and more\nDELETE FROM a; /* ; */ DELETE FROM b;\n";
    expect(toStatements(sql).map((s) => s.sql)).toEqual([
      "DELETE FROM a",
      "DELETE FROM b",
    ]);
  });
});

describe("parseOperations", () => {
  const names = ["add_book", "find_book"];

  it("only splits at the names it knows", () => {
    const file = "-- Notes\n-- add_book\n-- todo\nSELECT 1;\r\n--find_book\r\n";
    const operations = parseOperations(file, names);
    expect(operations.get("add_book")).toEqual([
      { sql: "SELECT 1", params: [] },
    ]);
    expect(operations.get("find_book")).toEqual([]);
  });

  it("rejects missing and repeated names", () => {
    expect(() => parseOperations("-- add_book", names)).toThrow(
      OperationsError,
    );
    expect(() =>
      parseOperations("-- add_book\n-- find_book\n-- add_book", names),
    ).toThrow(/twice/);
  });
});
