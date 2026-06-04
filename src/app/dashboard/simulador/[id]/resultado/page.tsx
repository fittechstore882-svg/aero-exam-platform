import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  Badge,
  Card,
  LinkButton,
  PageHeader,
} from "@/components/ui";
import { EXAM_TYPE_LABELS } from "@/lib/constants";
import { ProtectedImage } from "@/components/protected-image";

type Opt = "A" | "B" | "C" | "D";

type QuestionOptions = {
  optionAText: string | null;
  optionBText: string | null;
  optionCText: string | null;
  optionDText: string | null;
};

function optionText(q: QuestionOptions, opt: Opt): string | null {
  switch (opt) {
    case "A":
      return q.optionAText;
    case "B":
      return q.optionBText;
    case "C":
      return q.optionCText;
    case "D":
      return q.optionDText;
  }
}

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

export default async function ResultadoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const simulation = await prisma.simulation.findFirst({
    where: { id, userId: user.id },
    include: {
      access: { include: { package: true } },
      questions: {
        orderBy: { order: "asc" },
        include: {
          question: {
            include: {
              images: { orderBy: { order: "asc" } },
              discipline: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!simulation) notFound();
  if (simulation.status !== "COMPLETED") {
    redirect(`/dashboard/simulador/${id}`);
  }

  const passingScore = simulation.licenseId
    ? ((await prisma.license.findUnique({
        where: { id: simulation.licenseId },
        select: { passingScore: true },
      }))?.passingScore ?? 75)
    : 75;

  const detailedFeedback = simulation.access?.package?.detailedFeedback ?? true;
  const passed = simulation.result === "PASSED";
  const score = simulation.score ?? 0;

  // Desempenho por disciplina.
  const byDiscipline = new Map<
    string,
    { name: string; correct: number; total: number }
  >();
  for (const sq of simulation.questions) {
    const d = sq.question.discipline;
    const entry = byDiscipline.get(d.id) ?? {
      name: d.name,
      correct: 0,
      total: 0,
    };
    entry.total += 1;
    if (sq.correct) entry.correct += 1;
    byDiscipline.set(d.id, entry);
  }
  const disciplineRows = [...byDiscipline.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  const wrong = simulation.questions.filter((sq) => !sq.correct);

  return (
    <>
      <PageHeader
        title="Resultado da simulação"
        description={EXAM_TYPE_LABELS[simulation.type] ?? simulation.type}
        action={
          <LinkButton href="/dashboard/simulador" variant="secondary">
            Nova simulação
          </LinkButton>
        }
      />

      {/* Resumo */}
      <Card
        className={`mb-6 p-6 ${passed ? "border-green-200" : "border-red-200"}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Nota final</p>
            <p className="text-4xl font-bold text-slate-900">
              {score.toFixed(0)}%
            </p>
            <Badge color={passed ? "green" : "red"}>
              {passed ? "Aprovado" : "Reprovado"}
            </Badge>
            <span className="ml-2 text-xs text-slate-400">
              Nota mínima: {passingScore}%
            </span>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-semibold text-green-600">
                {simulation.correctCount ?? 0}
              </p>
              <p className="text-xs text-slate-500">Correctas</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-red-600">
                {simulation.wrongCount ?? 0}
              </p>
              <p className="text-xs text-slate-500">Erradas</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-slate-700">
                {formatClock(simulation.timeUsedSeconds ?? 0)}
              </p>
              <p className="text-xs text-slate-500">Tempo</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Desempenho por disciplina */}
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">
          Desempenho por disciplina
        </h2>
        <Card className="divide-y divide-slate-100">
          {disciplineRows.map((row) => {
            const pct = row.total > 0 ? (row.correct / row.total) * 100 : 0;
            return (
              <div key={row.name} className="p-4">
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{row.name}</span>
                  <span className="text-slate-500">
                    {row.correct}/{row.total} ({pct.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      pct >= passingScore ? "bg-green-500" : "bg-amber-500"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </Card>
      </section>

      {/* Questões erradas */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">
          Questões erradas ({wrong.length})
        </h2>
        {wrong.length === 0 ? (
          <Card className="p-6 text-center text-sm text-slate-500">
            Parabéns! Não errou nenhuma questão.
          </Card>
        ) : !detailedFeedback ? (
          <Card className="p-6 text-sm text-slate-600">
            Errou {wrong.length} questão(ões). O feedback detalhado (resposta
            correcta e explicação) está disponível nos pacotes Intermédio e
            Premium.
          </Card>
        ) : (
          <div className="space-y-4">
            {wrong.map((sq) => {
              const q = sq.question;
              const correct = q.correctOption as Opt;
              const chosen = sq.selectedOption as Opt | null;
              return (
                <Card key={sq.id} className="p-5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">
                      {q.discipline.name}
                    </span>
                    <Badge color="red">Errada</Badge>
                  </div>
                  <p className="font-medium text-slate-900">{q.statement}</p>

                  {q.images.length > 0 && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {q.images.map((img, idx) => (
                        <ProtectedImage
                          key={idx}
                          src={img.url}
                          caption={img.caption}
                        />
                      ))}
                    </div>
                  )}

                  <div className="mt-3 space-y-1 text-sm">
                    <p className="text-slate-600">
                      A sua resposta:{" "}
                      <span className="font-semibold text-red-600">
                        {chosen
                          ? `${chosen}. ${optionText(q, chosen) ?? ""}`
                          : "Sem resposta"}
                      </span>
                    </p>
                    <p className="text-slate-600">
                      Resposta correcta:{" "}
                      <span className="font-semibold text-green-600">
                        {correct}. {optionText(q, correct) ?? ""}
                      </span>
                    </p>
                  </div>

                  {q.explanation && (
                    <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                      <span className="font-medium">Explicação: </span>
                      {q.explanation}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
