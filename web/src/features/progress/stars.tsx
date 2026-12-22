import { Sprite } from "@/components/sprite";
import {
  countStars,
  STARS_PER_UNIT,
  starsFor,
  type UnitProgress,
} from "./progress";

type Props = {
  progress: UnitProgress | undefined;
  scale?: 2 | 3;
  className?: string;
};

export function Stars({
  progress,
  scale = 3,
  className = "flex gap-2",
}: Props) {
  return (
    <span
      role="img"
      aria-label={`${countStars(progress)} of ${STARS_PER_UNIT} stars`}
      className={className}
    >
      {Object.entries(starsFor(progress))
        // Earned stars first, so a row always fills from the left.
        .sort(([, a], [, b]) => Number(b) - Number(a))
        .map(([name, earned]) => (
          <Sprite
            key={name}
            name={earned ? "star" : "star-off"}
            scale={scale}
          />
        ))}
    </span>
  );
}
