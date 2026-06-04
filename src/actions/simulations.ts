"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import {
  assertDisciplinesAllowed,
  getAccessScope,
} from "@/lib/access";
import {
  assertSimulationQuotaAvailable,
  buildSimulation,
  countAvailableQuestions,
  gradeSimulation,
  type SubmittedAnswer,
} from "@/lib/simulation";
import type { OptionKey } from "@/generated/prisma/enums";

export type StartState = { error?: string };

// Inicia um exame padrão: parâmetros fixos da licença, todas as disciplinas do acesso.
export async function startStandardSimulation(
  _prev: StartState,
  formData: FormData,
): Promise<StartState> {
  const user = await requireUser();
  const accessId = String(formData.get("accessId") ?? "");

  const scope = await getAccessScope(user.id, accessId);
  if (!scope) return { error: "Acesso inválido ou expirado." };
  if (scope.disciplineIds.length === 0) {
    return { error: "Este acesso não tem disciplinas disponíveis." };
  }

  let simulationId: string;
  try {
    await assertSimulationQuotaAvailable(scope, scope.disciplineIds);
    simulationId = await buildSimulation({
      userId: user.id,
      scope,
      type: "STANDARD",
      disciplineIds: scope.disciplineIds,
      questionCount: scope.standardExamQuestionCount,
      durationMinutes: scope.standardExamDurationMinutes,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro ao iniciar simulação." };
  }

  redirect(`/dashboard/simulador/${simulationId}`);
}

// Inicia um exame especial: nº de questões, tempo e disciplinas escolhidos pelo utilizador.
export async function startSpecialSimulation(
  _prev: StartState,
  formData: FormData,
): Promise<StartState> {
  const user = await requireUser();
  const accessId = String(formData.get("accessId") ?? "");
  const disciplineIds = formData
    .getAll("disciplineIds")
    .map(String)
    .filter(Boolean);
  const questionCount = Number(formData.get("questionCount"));
  const durationMinutes = Number(formData.get("durationMinutes"));

  const scope = await getAccessScope(user.id, accessId);
  if (!scope) return { error: "Acesso inválido ou expirado." };
  if (disciplineIds.length === 0) {
    return { error: "Seleccione pelo menos uma disciplina." };
  }
  if (!Number.isFinite(questionCount) || questionCount < 1) {
    return { error: "Indique um número de questões válido." };
  }
  if (!Number.isFinite(durationMinutes) || durationMinutes < 1) {
    return { error: "Indique uma duração válida." };
  }

  // Regra crítica: disciplinas têm de pertencer ao âmbito do acesso.
  const allowedSet = new Set(scope.disciplineIds);
  if (disciplineIds.some((id) => !allowedSet.has(id))) {
    return { error: "Disciplinas fora do seu acesso." };
  }

  let simulationId: string;
  try {
    await assertDisciplinesAllowed(user.id, disciplineIds);
    await assertSimulationQuotaAvailable(scope, disciplineIds);

    const available = await countAvailableQuestions(disciplineIds);
    if (available === 0) {
      return { error: "Não há questões para as disciplinas escolhidas." };
    }

    simulationId = await buildSimulation({
      userId: user.id,
      scope,
      type: "SPECIAL",
      disciplineIds,
      questionCount: Math.min(questionCount, available),
      durationMinutes,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro ao iniciar simulação." };
  }

  redirect(`/dashboard/simulador/${simulationId}`);
}

// Submete e corrige a simulação.
export async function submitSimulation(
  simulationId: string,
  answers: { questionId: string; selectedOption: string | null }[],
  timeUsedSeconds: number,
): Promise<{ error?: string }> {
  const user = await requireUser();

  const normalized: SubmittedAnswer[] = answers.map((a) => ({
    questionId: a.questionId,
    selectedOption: a.selectedOption
      ? (a.selectedOption as OptionKey)
      : undefined,
  }));

  try {
    await gradeSimulation(
      simulationId,
      user.id,
      normalized,
      Math.max(0, Math.floor(timeUsedSeconds)),
    );
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro ao submeter." };
  }

  revalidatePath(`/dashboard/simulador/${simulationId}/resultado`);
  revalidatePath("/dashboard");
  return {};
}
