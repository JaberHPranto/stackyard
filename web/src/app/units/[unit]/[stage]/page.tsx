import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { StageLayout } from "@/components/stage-layout";
import { loadLab, loadUnit } from "@/features/lab/load";
import { type StageId, stageHref, stagesFor } from "@/features/lab/stages";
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
      stagesFor(unit).map((stage) => ({ unit: unit.slug, stage: stage.id })),
    );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { unit, stage } = await params;
  const content = await loadUnit(unit);
  const label =
    content && stagesFor(content.unit).find((s) => s.id === stage)?.label;
  return {
    title: label ? `${label}: ${content.unit.title}` : "Not found",
  };
}

export default async function StagePage({ params }: Props) {
  const { unit: slug, stage } = await params;
  const content = await loadUnit(slug);
  if (!content) notFound();
  const current = stagesFor(content.unit).find((s) => s.id === stage);
  if (!current) notFound();

  const { unit, unitCount, lesson, review, task } = content;
  const screens: Record<StageId, ReactNode> = {
    problem: lesson && (
      <ProblemStage unit={slug} goals={lesson.goals} problem={lesson.problem} />
    ),
    concept: lesson && <ConceptStage unit={slug} concept={lesson.concept} />,
    example: lesson && (
      <ExampleStage
        unit={slug}
        example={lesson.example}
        sql={lesson.exampleSql}
      />
    ),
    "warm-up": <WarmUpStage unit={slug} warmUp={review.warmUp} />,
    task: (
      <TaskStage
        unit={slug}
        task={task}
        card={unit.card}
        lookUp={
          lesson
            ? { label: "Reopen the lesson", href: stageHref(slug, "example") }
            : { label: "Look back at the other units", href: "/path" }
        }
      />
    ),
    reflect: (
      <ReflectStage
        unit={slug}
        unitNumber={unit.number}
        reflection={task.reflection}
        sources={review.sources}
        recap={review.recap}
      />
    ),
  };
  return (
    <StageLayout unit={unit} unitCount={unitCount} stage={current.id}>
      {screens[current.id]}
    </StageLayout>
  );
}
