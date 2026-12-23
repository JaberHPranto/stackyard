import { RichText } from "@/components/rich-text";
import type { Lesson } from "@/features/lab/schema";

export function Goals({ goals }: { goals: Lesson["goals"] }) {
  return (
    <section
      aria-labelledby="goals"
      className="border-pass border-l-4 pl-5 text-base leading-[25px]"
    >
      <h2 id="goals" className="font-pixel text-2xl text-pass leading-7">
        In this unit you'll learn to
      </h2>
      <ol className="mt-2 flex flex-wrap gap-x-10 gap-y-2">
        {goals.map((goal, index) => (
          <li key={goal} className="flex min-w-0 flex-[1_1_280px] gap-3">
            <span className="font-pixel text-2xl text-pass" aria-hidden="true">
              {index + 1}
            </span>
            <span>
              <RichText text={goal} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
