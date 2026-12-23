"use client";

import { Fragment, useState } from "react";
import { PanelTitle } from "@/components/panel-title";
import { RichText } from "@/components/rich-text";
import { Sprite } from "@/components/sprite";
import type { Concept } from "@/features/lab/schema";
import { cn } from "@/lib/cn";

type Props = { concept: Extract<Concept, { kind: "sort-facts" }> };

export function SortFacts({ concept }: Props) {
  const { tables, facts } = concept;
  /** The table picked for each fact, by the fact's column name. */
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [last, setLast] = useState<string | null>(null);

  const placed = facts.filter((fact) => picks[fact.column] === fact.belongsTo);
  const lastFact = facts.find((fact) => fact.column === last);
  const lastPick = lastFact && picks[lastFact.column];

  function pick(column: string, table: string) {
    setPicks({ ...picks, [column]: table });
    setLast(column);
  }

  return (
    <div className="flex flex-wrap items-start gap-x-16 gap-y-11">
      <section
        aria-label={concept.question}
        className="min-w-0 flex-[1.3_1_520px] max-sm:flex-[1_1_100%]"
      >
        <PanelTitle>{concept.question}</PanelTitle>
        <p className="mt-1.5 mb-[18px] text-base text-soft">
          <RichText text={concept.help} />
        </p>
        <div
          className="grid items-center gap-x-3 gap-y-4 p-1 sm:gap-x-[18px]"
          style={{
            gridTemplateColumns: `minmax(0, 1.5fr) repeat(${tables.length}, minmax(0, 1fr))`,
          }}
        >
          <span />
          {tables.map((table) => (
            <span
              key={table}
              className="text-center font-pixel text-2xl text-muted leading-[26px]"
            >
              {table}
            </span>
          ))}
          {facts.map((fact) => (
            <Fragment key={fact.column}>
              <span className="font-pixel text-2xl leading-[26px]">
                {fact.label}
              </span>
              {tables.map((table) => {
                const on = picks[fact.column] === table;
                const right = table === fact.belongsTo;
                return (
                  <button
                    key={table}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${fact.label}: ${table}`}
                    onClick={() => pick(fact.column, table)}
                    className={cn(
                      "pixel-frame flex h-14 items-center justify-center active:translate-y-0.5",
                      !on && "bg-panel [--frame:#5b8791]",
                      on && right && "bg-[#24503f] [--frame:var(--color-pass)]",
                      on && !right && "bg-fail [--frame:var(--color-boss)]",
                    )}
                  >
                    {on && (
                      <Sprite name={right ? "gem" : "gem-fail"} scale={2} />
                    )}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
        <p
          aria-live="polite"
          className="mt-[18px] min-h-[50px] text-base leading-[25px]"
        >
          {lastFact && lastPick && (
            <span
              className={
                lastPick === lastFact.belongsTo ? "text-pass" : "text-fail-text"
              }
            >
              <RichText text={lastFact.answers[lastPick] ?? ""} />
            </span>
          )}
        </p>
      </section>

      <section
        aria-label="Your tables"
        className="min-w-0 flex-[1_1_360px] max-sm:flex-[1_1_100%]"
      >
        <PanelTitle>Your tables</PanelTitle>
        <div className="mt-5 flex flex-col gap-6 px-1">
          {tables.map((table) => (
            <div
              key={table}
              className="pixel-frame bg-[#24505a] font-mono text-[14px] leading-[22px] [--frame:var(--color-learn)]"
            >
              <h3 className="border-[#3c6d77] border-b px-4 py-2.5 font-medium text-learn">
                {table}
              </h3>
              <p className="min-h-[42px] px-4 py-2.5">
                {placed
                  .filter((fact) => fact.belongsTo === table)
                  .map((fact) => fact.column)
                  .join(", ")}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-[22px] font-pixel text-[26px] text-task leading-7">
          {placed.length} of {facts.length} facts placed
        </p>
        <p className="mt-1 text-soft">
          <RichText text={concept.takeaway} />
        </p>
      </section>
    </div>
  );
}
