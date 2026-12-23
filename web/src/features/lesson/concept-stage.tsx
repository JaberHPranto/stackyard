import { ChipSays, SpeechTitle } from "@/components/chip-says";
import { PixelLink } from "@/components/pixel-button";
import { RichText } from "@/components/rich-text";
import { StageFooter, StageMain } from "@/components/stage-layout";
import type { Concept } from "@/features/lab/schema";
import { stageHref } from "@/features/lab/stages";
import { LinkGrid } from "./link-grid";
import { PickParent } from "./pick-parent";
import { SortFacts } from "./sort-facts";
import { Walkthrough } from "./walkthrough";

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

      <Activity concept={concept} />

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

function Activity({ concept }: { concept: Concept }) {
  switch (concept.kind) {
    case "link-grid":
      return <LinkGrid concept={concept} />;
    case "sort-facts":
      return <SortFacts concept={concept} />;
    case "walkthrough":
      return <Walkthrough concept={concept} />;
    case "pick-parent":
      return <PickParent concept={concept} />;
  }
}
