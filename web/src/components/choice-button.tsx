import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const STATES = {
  idle: "bg-panel [--frame:#5b8791]",
  picked: "bg-raised [--frame:var(--color-learn)]",
  right: "bg-[#24503f] [--frame:var(--color-pass)]",
  wrong: "bg-fail [--frame:var(--color-boss)]",
};

/** One option in a set. Pressed whenever its state isn't idle. */
export function ChoiceButton({
  state,
  className,
  ...props
}: ComponentProps<"button"> & { state: keyof typeof STATES }) {
  return (
    <button
      type="button"
      aria-pressed={state !== "idle"}
      className={cn(
        "pixel-frame min-h-11 px-[18px] py-2 text-left font-pixel text-2xl leading-[26px] active:translate-y-0.5",
        STATES[state],
        className,
      )}
      {...props}
    />
  );
}
