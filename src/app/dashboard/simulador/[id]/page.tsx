import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeTiming } from "@/lib/simulation";
import { ExamRunner, type ExamQuestion } from "./exam-runner";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const simulation = await prisma.simulation.findFirst({
    where: { id, userId: user.id },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: {
          question: {
            include: {
              images: { orderBy: { order: "asc" } },
              materials: true,
              discipline: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!simulation) notFound();
  if (simulation.status === "COMPLETED") {
    redirect(`/dashboard/simulador/${id}/resultado`);
  }

  // Tempo restante calculado a partir do início + duração.
  const { remainingSeconds, elapsedSeconds } = computeTiming(
    simulation.startedAt,
    simulation.durationMinutes,
  );

  // Nunca enviamos a resposta correcta para o cliente durante o exame.
  const questions: ExamQuestion[] = simulation.questions.map((sq) => ({
    questionId: sq.questionId,
    statement: sq.question.statement,
    disciplineName: sq.question.discipline.name,
    requiresMaterial: sq.question.requiresMaterial,
    images: sq.question.images.map((img) => ({
      url: img.url,
      caption: img.caption,
    })),
    options: {
      A: { text: sq.question.optionAText, image: sq.question.optionAImage },
      B: { text: sq.question.optionBText, image: sq.question.optionBImage },
      C: { text: sq.question.optionCText, image: sq.question.optionCImage },
      D: { text: sq.question.optionDText, image: sq.question.optionDImage },
    },
    materials: sq.question.requiresMaterial
      ? sq.question.materials.map((m) => ({
          title: m.title,
          type: m.type,
          url: m.url,
          description: m.description,
        }))
      : [],
    selectedOption: sq.selectedOption,
  }));

  return (
    <ExamRunner
      simulationId={simulation.id}
      type={simulation.type}
      questions={questions}
      durationMinutes={simulation.durationMinutes}
      remainingSeconds={remainingSeconds}
      elapsedSeconds={elapsedSeconds}
    />
  );
}
