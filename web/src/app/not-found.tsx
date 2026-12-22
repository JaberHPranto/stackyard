import { ChipSays, SpeechTitle } from "@/components/chip-says";
import { PixelLink } from "@/components/pixel-button";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <ChipSays pose="think">
        <SpeechTitle>Nothing is built here yet</SpeechTitle>
        <p className="mt-2 mb-6">
          This page doesn't exist, or its unit hasn't been written.
        </p>
        <PixelLink href="/">Back to the map</PixelLink>
      </ChipSays>
    </main>
  );
}
