import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Sprite } from "./sprite";

const POSES = {
  teach: "Chip the beaver, pointing at the lesson",
  think: "Chip the beaver, thinking",
  worry: "Chip the beaver, worried",
  win: "Chip the beaver, holding a star",
};

/** Chip beside a speech card. */
export function ChipSays({
  pose,
  children,
  className,
}: {
  pose: keyof typeof POSES;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-end gap-x-7 gap-y-5",
        className,
      )}
    >
      <Sprite
        name={`chip-${pose}`}
        scale={3}
        alt={POSES[pose]}
        className="-mr-8 -ml-1.5"
      />
      <div className="pixel-frame min-w-0 flex-[1_1_250px] bg-chalk px-[22px] pt-[18px] pb-5 text-coal [--frame:var(--color-task)]">
        {children}
      </div>
    </div>
  );
}

export function SpeechTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-balance font-pixel text-[44px] leading-[43px]">
      {children}
    </h1>
  );
}
