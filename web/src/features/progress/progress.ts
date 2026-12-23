import type { StageId } from "@/features/lab/stages";

export type Draft = { schema: string; operations: string };

/** A question the learner asked Chip, instead of answering his. */
export type Aside = { question: number; text: string; reply: string };

export type UnitProgress = {
  stage: StageId;
  warmUpAnswered: number;
  hintsOpened: number;
  /** Null until real checks pass. Records the hints used at that moment. */
  solvedWithHints: number | null;
  reflection: string[];
  /** Chip's reply to each answer. Null when he couldn't reply. */
  replies: Array<string | null>;
  asides: Aside[];
  explained: boolean;
  draft: Draft;
};

export const NEW_UNIT: UnitProgress = {
  stage: "problem",
  warmUpAnswered: 0,
  hintsOpened: 0,
  solvedWithHints: null,
  reflection: [],
  replies: [],
  asides: [],
  explained: false,
  draft: { schema: "", operations: "" },
};

export const STARS_PER_UNIT = 3;

export function starsFor(progress: UnitProgress | undefined) {
  if (!progress) return { solved: false, noHints: false, explained: false };
  return {
    solved: progress.solvedWithHints !== null,
    noHints: progress.solvedWithHints === 0,
    explained: progress.explained,
  };
}

export function countStars(progress: UnitProgress | undefined) {
  return Object.values(starsFor(progress)).filter(Boolean).length;
}
