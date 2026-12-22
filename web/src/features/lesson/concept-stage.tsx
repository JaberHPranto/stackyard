"use client";

import { Fragment, useState } from "react";
import { ChipSays, SpeechTitle } from "@/components/chip-says";
import { PanelTitle } from "@/components/panel-title";
import { PixelLink } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import { Sprite } from "@/components/sprite";
import { StageFooter, StageMain } from "@/components/stage-layout";
import type { Lesson } from "@/features/lab/schema";
import { stageHref } from "@/features/lab/stages";
import { cn } from "@/lib/cn";

type Props = { unit: string; concept: Lesson["concept"] };

const key = (left: number, right: number) => `${left}-${right}`;

export function ConceptStage({ unit, concept }: Props) {
  const { left, right } = concept;
  const [linked, setLinked] = useState(
    () => new Set(concept.linked.map(([l, r]) => key(l, r))),
  );

  function toggle(id: string) {
    const next = new Set(linked);
    if (!next.delete(id)) next.add(id);
    setLinked(next);
  }

  const rows = left.items.flatMap((leftName, l) =>
    right.items.flatMap((rightName, r) =>
      linked.has(key(l + 1, r + 1))
        ? [{ left: l + 1, leftName, right: r + 1, rightName }]
        : [],
    ),
  );

  return (
    <StageMain>
      <ChipSays pose="teach" className="max-w-[860px]">
        <SpeechTitle>{concept.title}</SpeechTitle>
        <p className="mt-2 text-base leading-[25px]">
          <RichText text={concept.body} />
        </p>
      </ChipSays>

      <div className="flex flex-wrap items-start gap-x-16 gap-y-11">
        <section
          aria-label={concept.question}
          className="min-w-0 flex-[1.15_1_520px]"
        >
          <PanelTitle>{concept.question}</PanelTitle>
          <p className="mt-1.5 mb-[18px] text-base text-soft">{concept.help}</p>
          <div
            className="grid items-center gap-x-3 gap-y-4 p-1 sm:gap-x-[18px]"
            style={{
              gridTemplateColumns: `minmax(0, 1.1fr) repeat(${right.items.length}, minmax(0, 1fr))`,
            }}
          >
            <span />
            {right.items.map((name) => (
              <span
                key={name}
                className="text-center font-pixel text-2xl text-muted leading-[26px]"
              >
                {name}
              </span>
            ))}
            {left.items.map((leftName, l) => (
              <Fragment key={leftName}>
                <span className="font-pixel text-[26px] leading-7">
                  {leftName}
                </span>
                {right.items.map((rightName, r) => {
                  const id = key(l + 1, r + 1);
                  const on = linked.has(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${leftName}, ${rightName}`}
                      onClick={() => toggle(id)}
                      className={cn(
                        "pixel-frame flex h-[76px] items-center justify-center active:translate-y-0.5",
                        on
                          ? "bg-[#2b6170] [--frame:var(--color-learn)]"
                          : "bg-panel [--frame:#5b8791]",
                      )}
                    >
                      {on && <Sprite name="link" scale={3} />}
                    </button>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </section>

        <section
          aria-label={`The ${concept.joinTable} table`}
          className="min-w-0 flex-[1_1_360px]"
        >
          <h2 className="font-medium font-mono text-base text-learn leading-8">
            {concept.joinTable}
          </h2>
          <div className="pixel-frame mx-1 mt-2.5 min-h-[210px] overflow-x-auto bg-[#24505a] [--frame:var(--color-learn)]">
            <table className="w-full text-left font-mono text-[14px] leading-[22px]">
              <thead>
                <tr className="border-[#3c6d77] border-b text-[#c3d8d8]">
                  <th scope="col" className="px-4 py-[11px] font-normal">
                    {left.column}
                  </th>
                  <th scope="col" className="px-4 py-[11px] font-normal">
                    {right.column}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={key(row.left, row.right)}
                    className="border-[#3c6d77] border-b"
                  >
                    <td className="px-4 py-[11px]">
                      {row.left}{" "}
                      <span className="text-[#b5cfd0]">{row.leftName}</span>
                    </td>
                    <td className="px-4 py-[11px]">
                      {row.right}{" "}
                      <span className="text-[#b5cfd0]">{row.rightName}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p
            aria-live="polite"
            className="mt-[18px] font-pixel text-[26px] text-task leading-7"
          >
            {rows.length === 1
              ? "1 link, 1 row"
              : `${rows.length} links, ${rows.length} rows`}
          </p>
          <p className="mt-1 text-soft">{concept.takeaway}</p>
        </section>
      </div>

      <StageFooter>
        <PixelLink tone="quiet" href={stageHref(unit, "problem")}>
          Back to the problem
        </PixelLink>
        <PixelLink href={stageHref(unit, "example")}>
          See a full example
        </PixelLink>
      </StageFooter>
    </StageMain>
  );
}
