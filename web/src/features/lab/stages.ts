export const STAGES = [
  { id: "problem", label: "Problem", tone: "learn" },
  { id: "concept", label: "Concept", tone: "learn" },
  { id: "example", label: "Example", tone: "learn" },
  { id: "warm-up", label: "Warm-up", tone: "learn" },
  { id: "task", label: "Task", tone: "task" },
  { id: "reflect", label: "Reflect", tone: "pass" },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

export function isStage(value: string): value is StageId {
  return STAGES.some((stage) => stage.id === value);
}

export function stageHref(unit: string, stage: StageId) {
  return `/units/${unit}/${stage}`;
}
