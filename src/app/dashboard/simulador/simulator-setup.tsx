"use client";

import { useActionState, useMemo, useState } from "react";
import {
  startSpecialSimulation,
  startStandardSimulation,
} from "@/actions/simulations";
import type { AccessScope } from "@/lib/access";
import {
  Badge,
  Card,
  FormMessage,
  Input,
  Label,
  Select,
} from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

type Mode = "standard" | "special";

export function SimulatorSetup({ scopes }: { scopes: AccessScope[] }) {
  const [accessId, setAccessId] = useState(scopes[0].accessId);
  const [mode, setMode] = useState<Mode>("standard");

  const scope = useMemo(
    () => scopes.find((s) => s.accessId === accessId) ?? scopes[0],
    [scopes, accessId],
  );

  return (
    <div className="space-y-6">
      {scopes.length > 1 && (
        <div>
          <Label htmlFor="access">Acesso</Label>
          <Select
            id="access"
            value={accessId}
            onChange={(e) => setAccessId(e.target.value)}
          >
            {scopes.map((s) => (
              <option key={s.accessId} value={s.accessId}>
                {s.licenseName} ({s.licenseCode}) — {s.specialtyName}
              </option>
            ))}
          </Select>
        </div>
      )}

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">
              {scope.licenseName} ({scope.licenseCode})
            </h2>
            <p className="text-sm text-slate-500">{scope.specialtyName}</p>
          </div>
          <Badge color="green">
            {scope.disciplineIds.length} disciplina(s)
          </Badge>
        </div>
      </Card>

      {/* Selector de modo */}
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setMode("standard")}
          className={`rounded-md px-4 py-2 text-sm font-medium transition ${
            mode === "standard"
              ? "bg-sky-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Exame padrão
        </button>
        <button
          type="button"
          onClick={() => setMode("special")}
          className={`rounded-md px-4 py-2 text-sm font-medium transition ${
            mode === "special"
              ? "bg-sky-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Exame especial
        </button>
      </div>

      {mode === "standard" ? (
        <StandardForm scope={scope} />
      ) : (
        <SpecialForm scope={scope} />
      )}
    </div>
  );
}

function StandardForm({ scope }: { scope: AccessScope }) {
  const [state, action] = useActionState(startStandardSimulation, {});
  return (
    <Card className="p-6">
      <form action={action} className="space-y-4">
        <input type="hidden" name="accessId" value={scope.accessId} />
        <p className="text-sm text-slate-600">
          O exame padrão reflecte o formato oficial definido pela autoridade
          aeronáutica. Os parâmetros não são configuráveis.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <Stat label="Questões" value={`${scope.standardExamQuestionCount}`} />
          <Stat
            label="Tempo"
            value={`${scope.standardExamDurationMinutes} min`}
          />
          <Stat label="Nota mínima" value={`${scope.passingScore}%`} />
          <Stat label="Disciplinas" value={`${scope.disciplineIds.length}`} />
        </div>
        <FormMessage>{state.error}</FormMessage>
        <SubmitButton pendingText="A preparar...">
          Iniciar exame padrão
        </SubmitButton>
      </form>
    </Card>
  );
}

function SpecialForm({ scope }: { scope: AccessScope }) {
  const [state, action] = useActionState(startSpecialSimulation, {});
  const allIds = scope.disciplineIds;
  const [selected, setSelected] = useState<Set<string>>(new Set(allIds));

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allSelected = selected.size === allIds.length;

  return (
    <Card className="p-6">
      <form action={action} className="space-y-5">
        <input type="hidden" name="accessId" value={scope.accessId} />

        <div>
          <div className="mb-2 flex items-center justify-between">
            <Label>Disciplinas e módulos</Label>
            <button
              type="button"
              onClick={() =>
                setSelected(allSelected ? new Set() : new Set(allIds))
              }
              className="text-xs font-medium text-sky-600 hover:underline"
            >
              {allSelected ? "Limpar" : "Seleccionar todas"}
            </button>
          </div>
          <div className="space-y-3">
            {scope.modules.map((mod) => (
              <div
                key={mod.id}
                className="rounded-lg border border-slate-200 p-3"
              >
                <p className="mb-2 text-sm font-semibold text-slate-700">
                  {mod.name}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {mod.disciplines.map((d) => (
                    <label
                      key={d.id}
                      className="flex items-center gap-2 text-sm text-slate-700"
                    >
                      <input
                        type="checkbox"
                        name="disciplineIds"
                        value={d.id}
                        checked={selected.has(d.id)}
                        onChange={() => toggle(d.id)}
                        className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                      />
                      {d.name}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="questionCount">Número de questões</Label>
            <Input
              id="questionCount"
              name="questionCount"
              type="number"
              min={1}
              defaultValue={10}
              required
            />
          </div>
          <div>
            <Label htmlFor="durationMinutes">Tempo (minutos)</Label>
            <Input
              id="durationMinutes"
              name="durationMinutes"
              type="number"
              min={1}
              defaultValue={20}
              required
            />
          </div>
        </div>

        <p className="text-xs text-slate-400">
          O sistema selecciona aleatoriamente as questões das disciplinas
          escolhidas. Se pedir mais questões do que as disponíveis, serão usadas
          todas as existentes.
        </p>

        <FormMessage>{state.error}</FormMessage>
        <SubmitButton pendingText="A preparar...">
          Iniciar exame especial
        </SubmitButton>
      </form>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-semibold text-slate-900">{value}</p>
    </div>
  );
}
