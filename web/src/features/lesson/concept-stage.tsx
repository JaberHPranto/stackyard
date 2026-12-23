import { ChipSays, SpeechTitle } from "@/components/chip-says";
import { PixelLink } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import { StageFooter, StageMain } from "@/components/stage-layout";
import type { Concept } from "@/features/lab/schema";
import { stageHref } from "@/features/lab/stages";
import { LinkGrid } from "./link-grid";
import { SortFacts } from "./sort-facts";

type Props = { unit: string; concept: Concept };

export function ConceptStage({ unit, concept }: Props) {
  return (
    <StageMain>
      <ChipSays pose="teach" className="max-w-[860px]">
        <SpeechTitle>{concept.title}</SpeechTitle>
        <p className="mt-2 text-base leading-[25px]">
          <RichText text={concept.body} />
        </p>
      </ChipSays>

      {concept.kind === "link-grid" ? (
        <LinkGrid concept={concept} />
      ) : (
        <SortFacts concept={concept} />
      )}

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
