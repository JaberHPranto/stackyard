import Image from "next/image";
import type { Boss } from "@/features/lab/schema";
import { cn } from "@/lib/cn";

/** Where each picture goes in the 360 by 120 scene, as percentages. */
const SCENES = {
  snail: {
    fight: [
      { src: "chip-worry", left: 21.9, top: 24.2, width: 22.22 },
      { src: "snail", left: 51.1, top: 0.8, width: 42.8 },
    ],
    won: [
      { src: "chip-win", left: 21.9, top: 24.2, width: 22.22 },
      { src: "snail-beaten", left: 51.1, top: 0.8, width: 42.8 },
    ],
  },
  flood: {
    fight: [
      { src: "flood", left: 0, top: 0, width: 100 },
      { src: "chip-brace", left: 28.9, top: 25, width: 22.22 },
    ],
    won: [
      { src: "flood-beaten", left: 0, top: 0, width: 100 },
      { src: "chip-win", left: 26.7, top: 25, width: 22.22 },
    ],
  },
};

type Props = {
  boss: Boss;
  /** Null until a run has measured it. */
  score: number | null;
};

export function BossBattle({ boss, score }: Props) {
  const shown = score ?? boss.start;
  const beaten = shown <= boss.target;
  const health = Math.min(100, (shown / boss.start) * 100);
  return (
    <section
      aria-label="Boss"
      className="pixel-frame flex min-w-0 flex-[1_1_100%] flex-wrap bg-ink [--frame:var(--color-line)]"
    >
      <div
        role="img"
        aria-label={beaten ? boss.beatenScene : boss.scene}
        className="relative aspect-[3/1] w-full max-w-[720px] flex-none overflow-hidden"
      >
        <Image
          src="/art/battle.png"
          alt=""
          fill
          className="[image-rendering:pixelated]"
        />
        {SCENES[boss.art][beaten ? "won" : "fight"].map((piece) => (
          // biome-ignore lint/performance/noImgElement: pixel art keeps its own height
          <img
            key={piece.src}
            src={`/art/${piece.src}.png`}
            alt=""
            className="absolute [image-rendering:pixelated]"
            style={{
              left: `${piece.left}%`,
              top: `${piece.top}%`,
              width: `${piece.width}%`,
            }}
          />
        ))}
      </div>
      <div
        aria-live="polite"
        className="flex min-w-0 flex-[1_1_380px] flex-col justify-center gap-3 px-6 py-5 max-sm:flex-[1_1_100%]"
      >
        <h2 className="font-pixel text-[40px] leading-[38px]">
          {beaten ? `${boss.name} is beaten` : boss.name}
        </h2>
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-soft">
          {boss.measure}
          <strong
            className={cn(
              "font-normal font-pixel text-[32px] leading-8",
              beaten ? "text-pass" : "text-boss",
            )}
          >
            {shown.toLocaleString("en")}
          </strong>
        </p>
        <div aria-hidden="true" className="h-6 bg-raised">
          <div
            className={cn("h-full min-w-1.5", beaten ? "bg-pass" : "bg-boss")}
            style={{ width: `${health}%` }}
          />
        </div>
        <p className="text-[14px] text-muted">
          {score === null
            ? `Measured with the starter SQL. ${boss.goal}.`
            : `${boss.goal}.`}
        </p>
        <p>{beaten ? boss.beaten : boss.move}</p>
      </div>
    </section>
  );
}
