import { existsSync, watch } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { errorMessage } from "@/lib/postgres";
import { loadLab, loadUnit } from "../lab/load";
import type { Task } from "../lab/schema";
import type { Draft } from "../progress/progress";
import { starterFor } from "../task/starter";
import { hasPassed, report } from "./report";
import { runInChild, stopChild } from "./run-in-child";

const WORK_DIR = path.join(process.cwd(), "..", "work");
const FILES = ["schema", "operations"] as const satisfies Array<keyof Draft>;

const USAGE = `Checks the SQL in your work folder.

  pnpm judge 1           check unit 1 once
  pnpm judge 1 --watch   check again each time you save

Units:`;

const print = (text: string) => process.stdout.write(`${text}\n`);

/** Writes the starter files that are missing. Never touches one that exists. */
async function createMissing(dir: string, task: Task) {
  await mkdir(dir, { recursive: true });
  const starter = starterFor(task);
  const missing = FILES.filter(
    (name) => !existsSync(path.join(dir, `${name}.sql`)),
  );
  for (const name of missing) {
    const text = `${starter[name].trimEnd()}\n`;
    await writeFile(path.join(dir, `${name}.sql`), text, { flag: "wx" });
  }
  return missing.map((name) => `${name}.sql`);
}

async function check(unit: string, dir: string, task: Task) {
  const [schema, operations] = await Promise.all(
    FILES.map((name) => readFile(path.join(dir, `${name}.sql`), "utf8")),
  );
  const result = await runInChild({
    unit,
    schema: schema ?? "",
    operations: operations ?? "",
    operationNames: task.operations.map((operation) => operation.name),
  });
  print(report(task, result));
  return hasPassed(result);
}

/** Checks after each save, one run at a time, until the command is stopped. */
function checkOnSave(run: () => Promise<unknown>, dir: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let again = false;

  async function next() {
    if (running) {
      again = true;
      return;
    }
    running = true;
    print(`\n--- ${new Date().toLocaleTimeString("en-GB")} ---`);
    // An editor can hold a file for a moment, so report it and keep watching.
    await run().catch((error) => print(errorMessage(error)));
    running = false;
    if (again) {
      again = false;
      next();
    }
  }

  watch(dir, () => {
    // One save can count as several changes.
    clearTimeout(timer);
    timer = setTimeout(next, 150);
  });
  next();
  return new Promise<never>(() => {});
}

/** Returns the exit code: 0 passed, 1 not yet, 2 the command was wrong. */
export async function main(args: string[]) {
  const watching = args.includes("--watch");
  const [wanted] = args.filter((arg) => !arg.startsWith("--"));
  const { units } = await loadLab();
  const found = units.find(
    (unit) => unit.slug === wanted || unit.number === Number(wanted),
  );
  const content = found && (await loadUnit(found.slug));
  if (!content) {
    if (wanted) print(`There's no unit "${wanted}".\n`);
    print(USAGE);
    for (const unit of units) print(`  ${unit.number}  ${unit.title}`);
    return wanted ? 2 : 0;
  }

  const { unit, task } = content;
  const dir = path.join(WORK_DIR, unit.slug);
  const created = await createMissing(dir, task);
  print(`Unit ${unit.number}: ${task.title}`);
  if (created.length > 0) {
    print(`Created ${created.join(" and ")} in work/${unit.slug}`);
    if (!watching) {
      print("Write your design there, then run this again.");
      return 0;
    }
  }

  const run = () => check(unit.slug, dir, task);
  if (watching) return checkOnSave(run, dir);
  print("");
  try {
    return (await run()) ? 0 : 1;
  } finally {
    stopChild();
  }
}
