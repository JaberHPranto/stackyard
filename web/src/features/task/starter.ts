import type { Task } from "@/features/lab/schema";
import type { Draft } from "@/features/progress/progress";

export function starterFor(task: Task): Draft {
  return {
    schema: task.starter.schema ?? "-- Create the tables this task needs.\n",
    operations:
      task.starter.operations ??
      task.operations
        .map(
          ({ name, params }) =>
            `-- ${name}\n-- uses ${params.map((p) => `:${p}`).join(", ")}\n`,
        )
        .join("\n\n"),
  };
}
