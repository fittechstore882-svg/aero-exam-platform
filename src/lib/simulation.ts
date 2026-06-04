import { prisma } from "@/lib/prisma";
import type { AccessScope } from "@/lib/access";
import type { ExamType, OptionKey } from "@/generated/prisma/enums";

// Tempo restante/decorrido de uma simulação a partir do início + duração.
export function computeTiming(
  startedAt: Date,
  durationMinutes: number,
): { remainingSeconds: number; elapsedSeconds: number } {
  const deadline = startedAt.getTime() + durationMinutes * 60 * 1000;
  const remainingSeconds = Math.max(
    0,
    Math.round((deadline - Date.now()) / 1000),
  );
  return {
    remainingSeconds,
    elapsedSeconds: durationMinutes * 60 - remainingSeconds,
  };
}

// Baralha um array (Fisher–Yates) sem mutar o original.
function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Nº de questões disponíveis num conjunto de disciplinas.
export async function countAvailableQuestions(
  disciplineIds: string[],
): Promise<number> {
  if (disciplineIds.length === 0) return 0;
  return prisma.question.count({
    where: { disciplineId: { in: disciplineIds } },
  });
}

// Nº de simulações já realizadas que incluíram uma dada disciplina (por acesso).
async function simulationsUsedPerDiscipline(
  accessId: string,
  disciplineIds: string[],
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (const disciplineId of disciplineIds) {
    const used = await prisma.simulation.count({
      where: {
        accessId,
        questions: { some: { question: { disciplineId } } },
      },
    });
    counts.set(disciplineId, used);
  }
  return counts;
}

// Aplica o limite de simulações por disciplina do pacote (Básico/Intermédio/Premium).
// Lança erro se alguma disciplina escolhida já atingiu o limite.
export async function assertSimulationQuotaAvailable(
  scope: AccessScope,
  disciplineIds: string[],
): Promise<void> {
  const max = scope.maxSimulationsPerDiscipline;
  if (max === null) return; // ilimitado
  const used = await simulationsUsedPerDiscipline(scope.accessId, disciplineIds);
  for (const id of disciplineIds) {
    if ((used.get(id) ?? 0) >= max) {
      throw new Error(
        `Atingiu o limite de ${max} simulações para uma das disciplinas escolhidas.`,
      );
    }
  }
}

export type BuildSimulationParams = {
  userId: string;
  scope: AccessScope;
  type: ExamType;
  disciplineIds: string[];
  questionCount: number;
  durationMinutes: number;
};

// Cria a simulação e selecciona aleatoriamente as questões das disciplinas escolhidas.
export async function buildSimulation(
  params: BuildSimulationParams,
): Promise<string> {
  const { userId, scope, type, disciplineIds, questionCount, durationMinutes } =
    params;

  const pool = await prisma.question.findMany({
    where: { disciplineId: { in: disciplineIds } },
    select: { id: true },
  });
  if (pool.length === 0) {
    throw new Error("Não há questões disponíveis para as disciplinas escolhidas.");
  }

  const selected = shuffle(pool).slice(0, Math.min(questionCount, pool.length));

  const simulation = await prisma.simulation.create({
    data: {
      type,
      userId,
      accessId: scope.accessId,
      licenseId: scope.licenseId,
      totalQuestions: selected.length,
      durationMinutes,
      questions: {
        create: selected.map((q, index) => ({
          questionId: q.id,
          order: index,
        })),
      },
    },
  });

  return simulation.id;
}

export type SubmittedAnswer = { questionId: string; selectedOption?: OptionKey };

// Corrige a simulação: (correctas ÷ total) × 100, resultado vs nota mínima.
export async function gradeSimulation(
  simulationId: string,
  userId: string,
  answers: SubmittedAnswer[],
  timeUsedSeconds: number,
): Promise<void> {
  const simulation = await prisma.simulation.findFirst({
    where: { id: simulationId, userId },
    include: {
      questions: { include: { question: true } },
    },
  });
  if (!simulation) throw new Error("Simulação não encontrada.");
  if (simulation.status !== "IN_PROGRESS") return; // já corrigida

  const passingScore = simulation.licenseId
    ? ((await prisma.license.findUnique({
        where: { id: simulation.licenseId },
        select: { passingScore: true },
      }))?.passingScore ?? 75)
    : 75;

  const answerMap = new Map(
    answers.map((a) => [a.questionId, a.selectedOption]),
  );

  let correctCount = 0;
  await prisma.$transaction(async (tx) => {
    for (const sq of simulation.questions) {
      const selected = answerMap.get(sq.questionId);
      const correct = selected != null && selected === sq.question.correctOption;
      if (correct) correctCount += 1;
      await tx.simulationQuestion.update({
        where: { id: sq.id },
        data: { selectedOption: selected ?? null, correct },
      });
    }

    const total = simulation.questions.length;
    const score = total > 0 ? (correctCount / total) * 100 : 0;

    await tx.simulation.update({
      where: { id: simulationId },
      data: {
        status: "COMPLETED",
        finishedAt: new Date(),
        timeUsedSeconds,
        score,
        correctCount,
        wrongCount: total - correctCount,
        result: score >= passingScore ? "PASSED" : "FAILED",
      },
    });
  });
}
