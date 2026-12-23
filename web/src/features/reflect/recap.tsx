import { PanelTitle } from "@/components/panel-title";
import { RichText } from "@/components/rich-text";
import type { Lesson } from "@/features/lab/schema";

export function Recap({ points }: { points: Lesson["recap"] }) {
  return (
    <section
      aria-label="What to remember"
      className="pixel-frame mx-1 bg-panel px-6 pt-5 pb-6 [--frame:var(--color-pass)]"
    >
      <PanelTitle>What to remember</PanelTitle>
      <ul className="mt-3 grid gap-x-12 text-base text-soft leading-[25px] md:grid-cols-2 [&_strong]:text-chalk">
        {points.map((point) => (
          <li key={point} className="border-white/8 border-b py-3">
            <RichText text={point} />
          </li>
        ))}
      </ul>
    </section>
  );
}
