import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StageLayout } from "@/components/stage-layout";
import { loadLab, loadUnit } from "@/features/lab/load";
import { isStage, STAGES } from "@/features/lab/stages";
import { ConceptStage } from "@/features/lesson/concept-stage";
import { ExampleStage } from "@/features/lesson/example-stage";
import { ProblemStage } from "@/features/lesson/problem-stage";
import { WarmUpStage } from "@/features/lesson/warm-up-stage";
import { ReflectStage } from "@/features/reflect/reflect-stage";
import { TaskStage } from "@/features/task/task-stage";

type Props = PageProps<"/units/[unit]/[stage]">;

export async function generateStaticParams() {
  const { units } = await loadLab();
  return units
    .filter((unit) => unit.available)
    .flatMap((unit) =>
      STAGES.map((stage) => ({ unit: unit.slug, stage: stage.id })),
    );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { unit, stage } = await params;
  const content = await loadUnit(unit);
  const label = STAGES.find((s) => s.id === stage)?.label;
  return {
    title: content && label ? `${label}: ${content.unit.title}` : "Not found",
  };
}

export default async function StagePage({ params }: Props) {
  const { unit: slug, stage } = await params;
  const content = await loadUnit(slug);
  if (!content || !isStage(stage)) notFound();

  const { unit, unitCount, lesson, exampleSql, task } = content;
  const screens = {
    problem: (
      <ProblemStage unit={slug} goals={lesson.goals} problem={lesson.problem} />
    ),
    concept: <ConceptStage unit={slug} concept={lesson.concept} />,
    example: (
      <ExampleStage unit={slug} example={lesson.example} sql={exampleSql} />
    ),
    "warm-up": <WarmUpStage unit={slug} warmUp={lesson.warmUp} />,
    task: <TaskStage unit={slug} task={task} card={unit.card} />,
    reflect: (
      <ReflectStage
        unit={slug}
        unitNumber={unit.number}
        reflection={task.reflection}
        sources={lesson.sources}
        recap={lesson.recap}
      />
    ),
  };
  return (
    <StageLayout unit={unit} unitCount={unitCount} stage={stage}>
      {screens[stage]}
    </StageLayout>
  );
}
