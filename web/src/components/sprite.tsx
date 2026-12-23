import Image from "next/image";
import { cn } from "@/lib/cn";

/** Size of each image in art pixels. */
const SIZES = {
  "chip-idle": [80, 70],
  "chip-teach": [80, 70],
  "chip-think": [80, 70],
  "chip-build": [80, 70],
  "chip-worry": [80, 70],
  "chip-win": [80, 70],
  "chip-head": [44, 44],
  "chip-icon": [48, 48],
  star: [12, 11],
  "star-off": [12, 11],
  gem: [12, 10],
  "gem-fail": [12, 10],
  table: [16, 16],
  key: [16, 16],
  link: [16, 16],
  shield: [16, 16],
  receipt: [16, 16],
  arrows: [16, 16],
  bars: [16, 16],
  lens: [16, 16],
  crate: [16, 16],
  flag: [16, 16],
} as const;

type Props = {
  name: keyof typeof SIZES;
  /** Whole numbers only, so every art pixel stays square. */
  scale?: 1 | 2 | 3 | 4;
  alt?: string;
  className?: string;
};

export function Sprite({ name, scale = 1, alt = "", className }: Props) {
  const [width, height] = SIZES[name];
  return (
    <Image
      src={`/art/${name}.png`}
      alt={alt}
      width={width * scale}
      height={height * scale}
      draggable={false}
      className={cn(
        "block max-w-none flex-none [image-rendering:pixelated]",
        className,
      )}
    />
  );
}
