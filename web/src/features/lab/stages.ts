export const STAGES = [
  {
    id: "problem",
    purpose: "See why the obvious way fails",
    label: "Problem",
    tone: "learn",
  },
  {
    id: "concept",
    purpose: "Learn the idea that fixes it",
    label: "Concept",
    tone: "learn",
  },
  {
    id: "example",
    purpose: "Study a full solution, then try to break it",
    label: "Example",
    tone: "learn",
  },
  {
    id: "warm-up",
    purpose: "Check that it makes sense",
    label: "Warm-up",
    tone: "learn",
  },
  {
    id: "task",
    purpose: "Use it on a new problem",
    label: "Task",
    tone: "task",
  },
  {
    id: "reflect",
    purpose: "Explain your choice, and keep what matters",
    label: "Reflect",
    tone: "pass",
  },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

const LESSON_STAGES: StageId[] = ["problem", "concept", "example"];

/** A review unit has no lesson, so it starts at the warm-up. */
export function stagesFor({ review }: { review: boolean }) {
  return review
    ? STAGES.filter((stage) => !LESSON_STAGES.includes(stage.id))
    : [...STAGES];
}

export function stageHref(unit: string, stage: StageId) {
  return `/units/${unit}/${stage}`;
}
