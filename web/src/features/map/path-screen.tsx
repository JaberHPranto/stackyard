"use client";

import Link from "next/link";
import { LabHeader } from "@/components/lab-header";
import { PixelLink } from "@/components/pixel-button";
import type { MapUnit } from "@/features/lab/load";
import type { Lab } from "@/features/lab/schema";
import { stageHref, stagesFor } from "@/features/lab/stages";
import type { UnitProgress } from "@/features/progress/progress";
import { Stars } from "@/features/progress/stars";
import { useAllProgress } from "@/features/progress/store";

type Props = { lab: Omit<Lab, "units"> & { units: MapUnit[] } };

/** The same course as the map, as an outline you can read top to bottom. */
export function PathScreen({ lab }: Props) {
  const progress = useAllProgress();
  return (
    <div className="min-h-screen">
      <LabHeader title={lab.title} units={lab.units} view="/path" />
      <main className="mx-auto flex max-w-[1080px] flex-col gap-12 px-6 pt-10 pb-14 sm:px-8">
        {lab.regions.map((region, index) => (
          <section key={region.name} aria-labelledby={`part-${index}`}>
            <h2
              id={`part-${index}`}
              className="font-pixel text-4xl text-task leading-9"
            >
              Part {index + 1}: {region.goal}
            </h2>
            <p className="mt-1 text-muted">{region.name} on the map</p>
            <ol className="mt-4">
              {lab.units
                .filter((unit) => unit.region === region.name)
                .map((unit) => (
                  <UnitRow
                    key={unit.slug}
                    unit={unit}
                    progress={progress[unit.slug]}
                  />
                ))}
            </ol>
          </section>
        ))}
      </main>
    </div>
  );
}

function UnitRow({
  unit,
  progress,
}: {
  unit: MapUnit;
  progress: UnitProgress | undefined;
}) {
  const stages = stagesFor(unit);
  const stage = stages.find((s) => s.id === progress?.stage) ?? stages[0];
  if (!stage) return null;
  return (
    <li className="flex flex-wrap items-center gap-x-8 gap-y-4 border-white/10 border-t py-5">
      <div className="min-w-0 flex-[1_1_420px] max-sm:flex-[1_1_100%]">
        <h3 className="font-pixel text-[28px] leading-8">
          {unit.number}. {unit.title}
          {unit.boss && <span className="ml-3 text-boss">Boss</span>}
        </h3>
        <p className="text-base text-soft leading-[25px]">{unit.outcome}</p>
        {unit.available && (
          <ul className="mt-1 flex flex-wrap gap-x-5">
            {stages.map((s) => (
              <li key={s.id}>
                <Link
                  href={stageHref(unit.slug, s.id)}
                  className="flex min-h-11 items-center text-learn underline underline-offset-4"
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {unit.available ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 px-1">
          <Stars progress={progress} scale={2} className="flex gap-1" />
          <PixelLink tone="pass" href={stageHref(unit.slug, stage.id)}>
            {progress ? "Continue" : "Start"}
          </PixelLink>
        </div>
      ) : (
        <span className="text-muted">Not written yet</span>
      )}
    </li>
  );
}
