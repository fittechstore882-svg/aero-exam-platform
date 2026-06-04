"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { submitSimulation } from "@/actions/simulations";
import { Badge, Button, Card } from "@/components/ui";
import { EXAM_TYPE_LABELS, MATERIAL_TYPE_LABELS } from "@/lib/constants";
import { ProtectedImage } from "@/components/protected-image";

type Opt = "A" | "B" | "C" | "D";
const OPTIONS: Opt[] = ["A", "B", "C", "D"];

type OptionData = { text: string | null; image: string | null };

export type ExamQuestion = {
  questionId: string;
  statement: string;
  disciplineName: string;
  requiresMaterial: boolean;
  images: { url: string; caption: string | null }[];
  options: Record<Opt, OptionData>;
  materials: {
    title: string;
    type: string;
    url: string;
    description: string | null;
  }[];
  selectedOption: Opt | null;
};

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ExamRunner({
  simulationId,
  type,
  questions,
  durationMinutes,
  remainingSeconds,
  elapsedSeconds,
}: {
  simulationId: string;
  type: string;
  questions: ExamQuestion[];
  durationMinutes: number;
  remainingSeconds: number;
  elapsedSeconds: number;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Opt | undefined>>(() => {
    const initial: Record<string, Opt | undefined> = {};
    for (const q of questions) {
      initial[q.questionId] = q.selectedOption ?? undefined;
    }
    return initial;
  });
  const [secondsLeft, setSecondsLeft] = useState(remainingSeconds);
  const [showMaterials, setShowMaterials] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  const question = questions[current];
  const answeredCount = Object.values(answers).filter(Boolean).length;

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    const timeUsed = Math.min(
      durationMinutes * 60,
      elapsedSeconds + (remainingSeconds - secondsLeft),
    );
    const payload = questions.map((q) => ({
      questionId: q.questionId,
      selectedOption: answers[q.questionId] ?? null,
    }));
    const res = await submitSimulation(simulationId, payload, timeUsed);
    if (res.error) {
      submittedRef.current = false;
      setSubmitting(false);
      alert(res.error);
      return;
    }
    router.push(`/dashboard/simulador/${simulationId}/resultado`);
  }, [
    answers,
    durationMinutes,
    elapsedSeconds,
    questions,
    remainingSeconds,
    router,
    secondsLeft,
    simulationId,
  ]);

  // Cronómetro: decrementa a cada segundo enquanto houver tempo.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  // Submissão automática quando o tempo termina (deferida para fora do render).
  useEffect(() => {
    if (secondsLeft > 0) return;
    const t = setTimeout(() => void submit(), 0);
    return () => clearTimeout(t);
  }, [secondsLeft, submit]);

  function selectOption(opt: Opt) {
    setAnswers((prev) => ({ ...prev, [question.questionId]: opt }));
  }

  const lowTime = secondsLeft <= 60;

  return (
    <div className="space-y-4">
      {/* Cabeçalho fixo: tipo, progresso, cronómetro */}
      <Card className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <Badge color="sky">{EXAM_TYPE_LABELS[type] ?? type}</Badge>
          <span className="text-sm text-slate-600">
            {answeredCount}/{questions.length} respondidas
          </span>
        </div>
        <div
          className={`rounded-lg px-3 py-1.5 font-mono text-lg font-semibold ${
            lowTime ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-800"
          }`}
        >
          {formatClock(secondsLeft)}
        </div>
      </Card>

      {/* Navegador de questões */}
      <div className="flex flex-wrap gap-1.5">
        {questions.map((q, i) => {
          const answered = Boolean(answers[q.questionId]);
          const isCurrent = i === current;
          return (
            <button
              key={q.questionId}
              type="button"
              onClick={() => setCurrent(i)}
              className={`h-8 w-8 rounded-md text-xs font-medium transition ${
                isCurrent
                  ? "bg-sky-600 text-white"
                  : answered
                    ? "bg-green-100 text-green-700 hover:bg-green-200"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      {/* Questão actual */}
      <Card className="p-6">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">
            Questão {current + 1} de {questions.length}
          </span>
          <Badge color="slate">{question.disciplineName}</Badge>
        </div>

        <p className="text-base text-slate-900">{question.statement}</p>

        {question.images.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {question.images.map((img, i) => (
              <ProtectedImage
                key={i}
                src={img.url}
                caption={img.caption}
              />
            ))}
          </div>
        )}

        {/* Materiais permitidos */}
        {question.requiresMaterial && question.materials.length > 0 && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <button
              type="button"
              onClick={() => setShowMaterials((v) => !v)}
              className="flex w-full items-center justify-between text-sm font-medium text-amber-800"
            >
              <span>Materiais permitidos ({question.materials.length})</span>
              <span>{showMaterials ? "−" : "+"}</span>
            </button>
            {showMaterials && (
              <ul className="mt-2 space-y-1">
                {question.materials.map((m, i) => (
                  <li key={i} className="text-sm">
                    <a
                      href={m.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-sky-700 hover:underline"
                    >
                      {m.title}
                    </a>
                    <span className="ml-2 text-xs text-amber-700">
                      {MATERIAL_TYPE_LABELS[m.type] ?? m.type}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Opções */}
        <div className="mt-5 space-y-2">
          {OPTIONS.map((opt) => {
            const data = question.options[opt];
            if (!data.text && !data.image) return null;
            const selected = answers[question.questionId] === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => selectOption(opt)}
                className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition ${
                  selected
                    ? "border-sky-500 bg-sky-50 ring-1 ring-sky-500"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    selected
                      ? "bg-sky-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {opt}
                </span>
                <span className="flex-1">
                  {data.text && (
                    <span className="text-sm text-slate-800">{data.text}</span>
                  )}
                  {data.image && (
                    <ProtectedImage src={data.image} caption={null} />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Navegação */}
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          onClick={() => setCurrent((i) => Math.max(0, i - 1))}
          disabled={current === 0}
        >
          ← Anterior
        </Button>
        {current < questions.length - 1 ? (
          <Button onClick={() => setCurrent((i) => i + 1)}>Seguinte →</Button>
        ) : (
          <Button
            variant="primary"
            onClick={() => void submit()}
            disabled={submitting}
          >
            {submitting ? "A submeter..." : "Terminar e submeter"}
          </Button>
        )}
      </div>

      <div className="flex justify-end">
        {current < questions.length - 1 && (
          <Button
            variant="ghost"
            onClick={() => void submit()}
            disabled={submitting}
            className="text-sm"
          >
            Terminar agora
          </Button>
        )}
      </div>
    </div>
  );
}
