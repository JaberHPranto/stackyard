import { PanelTitle } from "@/components/panel-title";
import type { Sources } from "@/features/lab/schema";

export function GoDeeper({ sources }: { sources: Sources }) {
  const { read, watch } = sources.goDeeper;
  return (
    <section className="flex flex-wrap gap-x-16 gap-y-9">
      <div className="min-w-0 flex-[1.6_1_560px] max-sm:flex-[1_1_100%]">
        <PanelTitle>Go deeper</PanelTitle>
        <ul className="mt-5 flex flex-wrap gap-6 px-1">
          <SourceCard kind="Read" link={read} />
          {watch && <SourceCard kind="Watch" link={watch} />}
        </ul>
      </div>
      <div className="min-w-0 flex-[1_1_360px] max-sm:flex-[1_1_100%]">
        <h2 className="font-bold text-soft">This unit was checked against</h2>
        <ul className="mt-2 text-[14px] text-muted leading-[21px]">
          {sources.basedOn.map((source) => (
            <li key={source.url} className="py-2">
              <a href={source.url} className="text-learn underline">
                {source.title}
              </a>
              <span className="block">{source.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function SourceCard({
  kind,
  link,
}: {
  kind: string;
  link: Sources["goDeeper"]["read"];
}) {
  return (
    <li className="pixel-frame min-w-0 flex-[1_1_260px] bg-panel px-5 py-4 [--frame:var(--color-line)]">
      <span className="font-pixel text-task text-xl leading-6">{kind}</span>
      <a
        href={link.url}
        className="block font-pixel text-2xl text-learn leading-[26px] underline decoration-2 underline-offset-4"
      >
        {link.title}
      </a>
      <p className="mt-2 text-soft">{link.note}</p>
    </li>
  );
}
