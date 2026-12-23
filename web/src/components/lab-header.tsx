"use client";

import Link from "next/link";
import type { MapUnit } from "@/features/lab/load";
import { BackupDialog } from "@/features/progress/backup-dialog";
import { countStars, STARS_PER_UNIT } from "@/features/progress/progress";
import { useAllProgress } from "@/features/progress/store";
import { cn } from "@/lib/cn";
import { Sprite } from "./sprite";

const VIEWS = [
  { href: "/", label: "Map" },
  { href: "/path", label: "List" },
] as const;

type Props = {
  title: string;
  units: MapUnit[];
  view: (typeof VIEWS)[number]["href"];
};

export function LabHeader({ title, units, view }: Props) {
  const progress = useAllProgress();
  const stars = units.reduce(
    (sum, unit) => sum + countStars(progress[unit.slug]),
    0,
  );
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2.5 bg-ink px-5 py-3.5 sm:px-8">
      <span className="flex items-center gap-3.5 font-pixel text-4xl text-task">
        <Sprite name="chip-icon" />
        Stackyard
      </span>
      <h1 className="font-pixel text-[26px] text-soft leading-7">
        Lab 1: {title}
      </h1>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-2 font-pixel text-[26px] leading-7">
        <nav aria-label="Course view" className="flex">
          {VIEWS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === view ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center px-4 text-2xl outline-offset-0",
                href === view ? "bg-raised text-chalk" : "text-muted",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <BackupDialog />
        <span className="flex items-center gap-2.5">
          <Sprite name="star" scale={2} />
          {stars} of {units.length * STARS_PER_UNIT} stars
        </span>
      </div>
    </header>
  );
}
