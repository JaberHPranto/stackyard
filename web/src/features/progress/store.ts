"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { NEW_UNIT, type UnitProgress } from "./progress";

type ProgressState = {
  units: Record<string, UnitProgress>;
  lastUnit: string | null;
  update: (unit: string, change: Partial<UnitProgress>) => void;
  visit: (unit: string, stage: UnitProgress["stage"]) => void;
};

/** Kept in this browser until the API can store it. */
export const useProgress = create<ProgressState>()(
  persist(
    (set) => {
      const change = (
        state: ProgressState,
        unit: string,
        next: Partial<UnitProgress>,
      ) => ({
        units: {
          ...state.units,
          [unit]: { ...NEW_UNIT, ...state.units[unit], ...next },
        },
      });
      return {
        units: {},
        lastUnit: null,
        update: (unit, next) => set((state) => change(state, unit, next)),
        visit: (unit, stage) =>
          set((state) => ({
            ...change(state, unit, { stage }),
            lastUnit: unit,
          })),
      };
    },
    {
      name: "stackyard-progress",
      version: 1,
      partialize: ({ units, lastUnit }) => ({ units, lastUnit }),
    },
  ),
);

/**
 * False on the server and during hydration, when saved progress isn't readable.
 * Stops the first client render from differing from the server's HTML.
 */
export function useProgressReady() {
  return useSyncExternalStore(
    // `persist` is missing on the server, so only touch it inside the callbacks.
    (onChange) => useProgress.persist.onFinishHydration(onChange),
    () => useProgress.persist.hasHydrated(),
    () => false,
  );
}

export function useUnitProgress(unit: string) {
  const ready = useProgressReady();
  const saved = useProgress((state) => state.units[unit]);
  return ready && saved ? saved : NEW_UNIT;
}

const NOTHING_SAVED: Record<string, UnitProgress> = {};

export function useAllProgress() {
  const ready = useProgressReady();
  const saved = useProgress((state) => state.units);
  return ready ? saved : NOTHING_SAVED;
}
