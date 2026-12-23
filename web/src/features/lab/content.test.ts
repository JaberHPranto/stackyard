import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { runTry } from "@/features/lesson/example-db";
import { labSchema, lessonSchema, reviewSchema, taskSchema } from "./schema";

const LAB = path.join(import.meta.dirname, "../../../../labs/course-platform");
/** YAML 1.1 is what Python's parser speaks, so Python tools can read labs too. */
const parseLikePython = (text: string) => parse(text, { version: "1.1" });
const read = (file: string) => readFileSync(path.join(LAB, file), "utf8");
const lab = labSchema.parse(parse(read("lab.yaml")));

describe("lab content", () => {
  it("lists every unit folder in lab.yaml", () => {
    const slugs = lab.units.map((unit) => unit.slug);
    expect(slugs).toEqual(
      expect.arrayContaining(readdirSync(path.join(LAB, "units"))),
    );
  });

  const written = lab.units.filter((unit) =>
    existsSync(path.join(LAB, "units", unit.slug)),
  );
  describe.each(written.filter((unit) => unit.review))("$slug", ({ slug }) => {
    it.each([
      ["review.yaml", reviewSchema],
      ["task.yaml", taskSchema],
    ])("has a valid %s", (file, schema) => {
      const text = read(`units/${slug}/${file}`);
      expect(() => schema.parse(parse(text))).not.toThrow();
      expect(parseLikePython(text)).toEqual(parse(text));
    });
  });

  describe.each(written.filter((unit) => !unit.review))("$slug", ({ slug }) => {
    const lesson = lessonSchema.parse(parse(read(`units/${slug}/lesson.yaml`)));
    const sql = read(`units/${slug}/example.sql`);

    it("has a valid task", () => {
      expect(() =>
        taskSchema.parse(parse(read(`units/${slug}/task.yaml`))),
      ).not.toThrow();
    });

    it("means the same thing to Python as to JavaScript", () => {
      for (const file of ["lesson.yaml", "task.yaml"]) {
        const text = read(`units/${slug}/${file}`);
        expect(parseLikePython(text)).toEqual(parse(text));
      }
    });

    it("explains lines that exist in the example", () => {
      for (const reason of lesson.example.reasons)
        expect(sql).toContain(reason.line);
    });

    it("has an example that behaves the way the lesson says", async () => {
      for (const attempt of lesson.example.tries) {
        const result = await runTry(
          { schema: sql, seed: lesson.example.seed },
          attempt,
        );
        expect(result.status, attempt.label).toBe(attempt.outcome);
      }
    });
  });
});
