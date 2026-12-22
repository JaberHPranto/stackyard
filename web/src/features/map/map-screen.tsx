"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PixelLink } from "@/components/pixel-button";
import { Sprite } from "@/components/sprite";
import type { MapUnit } from "@/features/lab/load";
import type { Lab } from "@/features/lab/schema";
import { STAGES, stageHref } from "@/features/lab/stages";
import {
  countStars,
  STARS_PER_UNIT,
  starsFor,
  type UnitProgress,
} from "@/features/progress/progress";
import { Stars } from "@/features/progress/stars";
import { useProgress, useProgressReady } from "@/features/progress/store";
import { cn } from "@/lib/cn";
import { REGION_SPOTS, UNIT_SPOTS } from "./spots";

type Props = { lab: Omit<Lab, "units"> & { units: MapUnit[] } };

export function MapScreen({ lab }: Props) {
  const ready = useProgressReady();
  const saved = useProgress((state) => state.units);
  const lastUnit = useProgress((state) => state.lastUnit);
  const progress = ready ? saved : {};
  const [picked, setPicked] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const open = lab.units.filter((unit) => unit.available);
  const chipAt =
    (ready && open.find((unit) => unit.slug === lastUnit)) || open[0];
  const selected = lab.units.find((unit) => unit.slug === picked) ?? chipAt;
  const stars = lab.units.reduce(
    (sum, unit) => sum + countStars(progress[unit.slug]),
    0,
  );

  // The map is wider than a phone, so start with Chip in view.
  const chipLeft = chipAt && UNIT_SPOTS[chipAt.number - 1]?.left;
  useEffect(() => {
    const box = scroller.current;
    if (box && chipLeft !== undefined) {
      box.scrollLeft = (box.scrollWidth * chipLeft) / 100 - box.clientWidth / 2;
    }
  }, [chipLeft]);

  return (
    <div className="min-h-screen bg-sea">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2.5 bg-ink px-5 py-3.5 sm:px-8">
        <span className="flex items-center gap-3.5 font-pixel text-4xl text-task">
          <Sprite name="chip-icon" />
          Stackyard
        </span>
        <h1 className="font-pixel text-[26px] text-soft leading-7">
          Lab 1: {lab.title}
        </h1>
        <span className="flex items-center gap-2.5 font-pixel text-[26px] leading-7">
          <Sprite name="star" scale={2} />
          {stars} of {lab.units.length * STARS_PER_UNIT} stars
        </span>
      </header>

      <div ref={scroller} className="overflow-x-auto">
        <div className="relative mx-auto aspect-video min-w-[1080px] max-w-[1920px]">
          <Image
            src="/art/map.png"
            alt="An island with a path through four regions"
            fill
            priority
            className="[image-rendering:pixelated]"
          />
          {lab.regions.map((region, index) => (
            <span
              key={region}
              style={position(REGION_SPOTS[index])}
              className="pixel-frame -translate-1/2 absolute whitespace-nowrap bg-[#f3dfae] px-3.5 pt-0.5 pb-1 font-pixel text-[#3a2a22] text-[26px] leading-[25px] [--frame:#8a6d55]"
            >
              {region}
            </span>
          ))}
          {lab.units.map((unit) => (
            <div
              key={unit.slug}
              style={position(UNIT_SPOTS[unit.number - 1])}
              className="-m-[22px] absolute size-11"
            >
              <button
                type="button"
                aria-pressed={selected?.slug === unit.slug}
                aria-label={`Unit ${unit.number}: ${unit.title}`}
                onClick={() => setPicked(unit.slug)}
                className={cn(
                  "pixel-frame size-11 pb-1 font-pixel text-[30px] leading-10",
                  selected?.slug === unit.slug
                    ? "[--frame:#fff6d2]"
                    : "[--frame:#10181d]",
                  markerTone(unit, progress[unit.slug]),
                )}
              >
                {unit.number}
              </button>
              {countStars(progress[unit.slug]) > 0 && (
                <Stars
                  progress={progress[unit.slug]}
                  scale={2}
                  className="-ml-10 pointer-events-none absolute top-[50px] left-1/2 flex gap-1"
                />
              )}
              {unit === chipAt && (
                <Sprite
                  name="chip-idle"
                  scale={2}
                  alt="Chip is here"
                  className="pointer-events-none absolute bottom-[50px] left-[-42px]"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="relative mx-auto flex max-w-[1296px] flex-wrap items-stretch gap-x-11 gap-y-9 px-6 pt-4 pb-11 sm:px-9 lg:-mt-5 lg:pt-0">
        {selected && (
          <UnitCard unit={selected} progress={progress[selected.slug]} />
        )}
        <ConceptCards units={lab.units} progress={progress} />
      </div>
    </div>
  );
}

function position(spot: { left: number; top: number } | undefined) {
  return spot && { left: `${spot.left}%`, top: `${spot.top}%` };
}

function markerTone(unit: MapUnit, progress: UnitProgress | undefined) {
  if (starsFor(progress).solved) return "bg-pass text-coal";
  if (unit.available) return "bg-task text-coal";
  if (unit.boss) return "bg-boss text-coal";
  return "bg-raised text-chalk";
}

function UnitCard({
  unit,
  progress,
}: {
  unit: MapUnit;
  progress?: UnitProgress;
}) {
  const stage = STAGES.find((s) => s.id === progress?.stage) ?? STAGES[0];
  return (
    <section
      aria-live="polite"
      aria-label="Selected unit"
      className="pixel-frame flex min-w-0 flex-[1.7_1_520px] flex-wrap items-center gap-x-8 gap-y-5 bg-chalk px-[26px] pt-[22px] pb-[26px] text-coal [--frame:var(--color-task)] max-sm:flex-[1_1_100%]"
    >
      <div className="min-w-0 flex-[1_1_320px] max-sm:flex-[1_1_100%]">
        <h2 className="font-pixel text-[40px] leading-[39px]">
          {unit.number}. {unit.title}
        </h2>
        <p className="mt-1.5 text-base leading-[25px]">{unit.summary}</p>
      </div>
      {unit.available ? (
        <PixelLink tone="pass" href={stageHref(unit.slug, stage.id)}>
          {progress ? `Continue: ${stage.label}` : "Start the lesson"}
        </PixelLink>
      ) : (
        <span className="font-pixel text-2xl text-[#4d6266]">
          Not written yet
        </span>
      )}
    </section>
  );
}

function ConceptCards({
  units,
  progress,
}: {
  units: MapUnit[];
  progress: Record<string, UnitProgress>;
}) {
  const earned = units.flatMap((unit) =>
    unit.card && starsFor(progress[unit.slug]).solved ? [unit.card] : [],
  );
  return (
    <section className="pixel-frame min-w-0 flex-[1_1_340px] bg-[#12303a] px-6 pt-[18px] pb-6 [--frame:var(--color-raised)] max-sm:flex-[1_1_100%]">
      <h2 className="mb-4 font-pixel text-[26px] leading-[26px]">
        Concept cards
      </h2>
      {earned.length > 0 ? (
        <ul className="flex flex-wrap gap-4 px-1">
          {earned.map((card) => (
            <li
              key={card.name}
              className="pixel-frame flex size-14 items-center justify-center bg-chalk [--frame:var(--color-task)]"
            >
              <Sprite name={card.art} scale={3} alt={card.name} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-soft">Pass a unit's checks to earn its card.</p>
      )}
    </section>
  );
}
