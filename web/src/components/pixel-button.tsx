import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const TONES = {
  task: "bg-task text-coal [--frame:var(--color-task)] [--shade:var(--color-task-shade)]",
  pass: "bg-pass text-coal [--frame:var(--color-pass)] [--shade:var(--color-pass-shade)]",
  quiet:
    "bg-raised text-chalk [--frame:var(--color-raised)] [--shade:var(--color-raised-shade)]",
};

const BASE =
  "pixel-key inline-flex min-h-11 items-center px-5 font-pixel text-2xl leading-6 active:translate-y-0.5 disabled:opacity-60";

type Tone = { tone?: keyof typeof TONES };

export function PixelButton({
  tone = "task",
  className,
  ...props
}: ComponentProps<"button"> & Tone) {
  return (
    <button
      type="button"
      className={cn(BASE, TONES[tone], className)}
      {...props}
    />
  );
}

export function PixelLink({
  tone = "task",
  className,
  ...props
}: ComponentProps<typeof Link> & Tone) {
  return <Link className={cn(BASE, TONES[tone], className)} {...props} />;
}
