"use client";

import { Fragment, useState } from "react";
import { DataTable } from "@/components/data-table";
import { PanelTitle } from "@/components/panel-title";
import { RichText } from "@/components/rich-text";
import { Sprite } from "@/components/sprite";
import type { Concept } from "@/features/lab/schema";
import { cn } from "@/lib/cn";

type Props = { concept: Extract<Concept, { kind: "pick-parent" }> };

const plain = (value: string) => ({ value, wrong: false });

export function PickParent({ concept }: Props) {
  const { child, parent, link } = concept;
  /** The parent id for each child, in the order the children are listed. */
  const [links, setLinks] = useState(concept.start);

  return (
    <div className="flex flex-wrap items-start gap-x-16 gap-y-11">
      <section
        aria-label={concept.question}
        className="min-w-0 flex-[1.2_1_520px] max-sm:flex-[1_1_100%]"
      >
        <PanelTitle>{concept.question}</PanelTitle>
        <p className="mt-1.5 mb-[18px] text-base text-soft">
          <RichText text={concept.help} />
        </p>
        <div
          className="grid items-center gap-x-3 gap-y-4 p-1 sm:gap-x-[18px]"
          style={{
            gridTemplateColumns: `minmax(0, 1.2fr) repeat(${parent.items.length}, minmax(0, 1fr))`,
          }}
        >
          <span />
          {parent.items.map((name) => (
            <span
              key={name}
              className="text-center font-pixel text-2xl text-muted leading-[26px]"
            >
              {name}
            </span>
          ))}
          {child.items.map((item, row) => (
            <Fragment key={item}>
              <span className="font-pixel text-2xl leading-[26px]">{item}</span>
              {parent.items.map((name, index) => {
                const id = index + 1;
                const on = links[row] === id;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${item}: ${name}`}
                    onClick={() => setLinks(links.with(row, id))}
                    className={cn(
                      "pixel-frame flex h-[68px] items-center justify-center active:translate-y-0.5",
                      on
                        ? "bg-[#2b6170] [--frame:var(--color-learn)]"
                        : "bg-panel [--frame:#5b8791]",
                    )}
                  >
                    {on && <Sprite name="key" scale={3} />}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </section>

      <section
        aria-label="The tables"
        className="flex min-w-0 flex-[1_1_360px] flex-col gap-6 px-1 max-sm:flex-[1_1_100%]"
      >
        <DataTable
          name={parent.table}
          columns={["id", parent.column].map(plain)}
          rows={parent.items.map((name, i) => [plain(`${i + 1}`), plain(name)])}
        />
        <DataTable
          name={child.table}
          highlight
          columns={["id", link, child.column].map(plain)}
          rows={child.items.map((item, i) => [
            plain(`${i + 1}`),
            plain(`${links[i]}`),
            plain(item),
          ])}
        />
        <p
          aria-live="polite"
          className="font-pixel text-2xl text-task leading-7"
        >
          {parent.items
            .map(
              (name, i) =>
                `${name}: ${links.filter((id) => id === i + 1).length}`,
            )
            .join(", ")}
        </p>
        <p className="-mt-4 text-soft">
          <RichText text={concept.takeaway} />
        </p>
      </section>
    </div>
  );
}
