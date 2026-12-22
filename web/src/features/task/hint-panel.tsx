import { PixelButton } from "@/components/pixel-button";
import { Sprite } from "@/components/sprite";

const LEVELS = [
  "Ask me a question",
  "Point me to the lesson",
  "Tell me the approach",
];

type Props = { hints: string[]; opened: number; onOpen: () => void };

export function HintPanel({ hints, opened, onOpen }: Props) {
  return (
    <div className="pixel-frame bg-panel px-5 py-[18px] [--frame:var(--color-line)]">
      <div className="flex items-center gap-3.5">
        <Sprite name="chip-head" scale={2} />
        <h2 className="font-pixel text-[26px] leading-[26px]">Ask Chip</h2>
      </div>
      <div aria-live="polite">
        {hints.slice(0, opened).map((hint) => (
          <p key={hint} className="mt-2.5 text-[14px] text-soft leading-[22px]">
            {hint}
          </p>
        ))}
      </div>
      {opened < hints.length && (
        <PixelButton tone="quiet" onClick={onOpen} className="mt-3.5 mb-1 ml-1">
          {LEVELS[opened]}
        </PixelButton>
      )}
    </div>
  );
}
