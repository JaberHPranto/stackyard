import "server-only";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import {
  type LabUnit,
  labSchema,
  lessonSchema,
  reviewSchema,
  taskSchema,
} from "./schema";

const LAB_DIR = path.join(
  process.env.LABS_DIR ?? path.join(process.cwd(), "..", "labs"),
  "course-platform",
);

async function readYaml<T extends z.ZodType>(file: string, schema: T) {
  const result = schema.safeParse(parse(await readFile(file, "utf8")));
  if (!result.success) {
    throw new Error(`${file} is not valid:\n${z.prettifyError(result.error)}`);
  }
  return result.data as z.output<T>;
}

export type MapUnit = LabUnit & { number: number; available: boolean };

export async function loadLab() {
  const lab = await readYaml(path.join(LAB_DIR, "lab.yaml"), labSchema);
  const units: MapUnit[] = lab.units.map((unit, index) => ({
    ...unit,
    number: index + 1,
    available: existsSync(path.join(LAB_DIR, "units", unit.slug)),
  }));
  return { ...lab, units };
}

/** Returns null when the unit doesn't exist or hasn't been written yet. */
export async function loadUnit(slug: string) {
  const { units } = await loadLab();
  const unit = units.find((u) => u.slug === slug);
  if (!unit?.available) return null;

  const dir = path.join(LAB_DIR, "units", unit.slug);
  const task = await readYaml(path.join(dir, "task.yaml"), taskSchema);
  const base = { unit, unitCount: units.length, task };
  if (unit.review) {
    const review = await readYaml(path.join(dir, "review.yaml"), reviewSchema);
    return { ...base, review, lesson: null };
  }
  const lesson = await readYaml(path.join(dir, "lesson.yaml"), lessonSchema);
  const exampleSql = await readFile(path.join(dir, "example.sql"), "utf8");
  return { ...base, review: lesson, lesson: { ...lesson, exampleSql } };
}
