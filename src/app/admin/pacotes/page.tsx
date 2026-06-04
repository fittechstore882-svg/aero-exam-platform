import { prisma } from "@/lib/prisma";
import { createPackage } from "@/actions/admin";
import {
  Badge,
  Card,
  EmptyState,
  Input,
  Label,
  PageHeader,
  Select,
  Textarea,
} from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { formatCurrency } from "@/lib/format";
import { PACKAGE_TIER_LABELS, PACKAGE_TYPE_LABELS } from "@/lib/constants";

export default async function PackagesPage() {
  const [licenses, packages] = await Promise.all([
    prisma.license.findMany({
      where: { active: true },
      include: {
        specialty: true,
        modules: { include: { disciplines: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.package.findMany({
      include: {
        license: { include: { specialty: true } },
        _count: { select: { disciplines: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Pacotes"
        description="Defina preço, validade, disciplinas incluídas e limites de simulação."
      />

      <Card className="mb-6 p-5">
        <h2 className="mb-4 font-semibold text-slate-900">Novo pacote</h2>
        {licenses.length === 0 ? (
          <p className="text-sm text-slate-500">Crie primeiro uma licença.</p>
        ) : (
          <form action={createPackage} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Nome</Label>
                <Input id="name" name="name" required placeholder="PPL Completo - Premium" />
              </div>
              <div>
                <Label htmlFor="licenseId">Licença</Label>
                <Select id="licenseId" name="licenseId" required>
                  {licenses.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.specialty.name} · {l.code} — {l.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="tier">Nível</Label>
                <Select id="tier" name="tier" defaultValue="BASIC">
                  {Object.entries(PACKAGE_TIER_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="type">Tipo</Label>
                <Select id="type" name="type" defaultValue="COMPLETE">
                  {Object.entries(PACKAGE_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="price">Preço</Label>
                <Input id="price" name="price" type="number" min={0} step="0.01" required />
              </div>
              <div>
                <Label htmlFor="currency">Moeda</Label>
                <Input id="currency" name="currency" defaultValue="AOA" />
              </div>
              <div>
                <Label htmlFor="validityDays">Validade (dias)</Label>
                <Input id="validityDays" name="validityDays" type="number" defaultValue={30} min={1} />
              </div>
              <div>
                <Label htmlFor="maxSimulationsPerDiscipline">
                  Máx. simulações/disciplina (vazio = ilimitado)
                </Label>
                <Input id="maxSimulationsPerDiscipline" name="maxSimulationsPerDiscipline" type="number" min={1} />
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="detailedFeedback" className="h-4 w-4" />
                Feedback detalhado
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="advancedHistory" className="h-4 w-4" />
                Histórico avançado
              </label>
            </div>

            <div>
              <Label htmlFor="disciplineIds">
                Disciplinas incluídas (apenas para tipo &quot;Por módulo/disciplina&quot;)
              </Label>
              <Select id="disciplineIds" name="disciplineIds" multiple className="h-40">
                {licenses.map((l) => (
                  <optgroup key={l.id} label={`${l.code} — ${l.name}`}>
                    {l.modules.flatMap((m) =>
                      m.disciplines.map((d) => (
                        <option key={d.id} value={d.id}>
                          {m.name} · {d.name}
                        </option>
                      )),
                    )}
                  </optgroup>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="description">Descrição (opcional)</Label>
              <Textarea id="description" name="description" rows={2} />
            </div>

            <SubmitButton>Criar pacote</SubmitButton>
          </form>
        )}
      </Card>

      {packages.length === 0 ? (
        <EmptyState>Ainda não há pacotes.</EmptyState>
      ) : (
        <Card className="divide-y divide-slate-100">
          {packages.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-900">{p.name}</span>
                  <Badge color="sky">{PACKAGE_TIER_LABELS[p.tier]}</Badge>
                  <Badge>{PACKAGE_TYPE_LABELS[p.type]}</Badge>
                  {!p.active && <Badge color="red">Inactivo</Badge>}
                </div>
                <p className="text-xs text-slate-500">
                  {p.license.specialty.name} · {p.license.code} ·{" "}
                  {formatCurrency(p.price.toString(), p.currency)} · {p.validityDays} dias ·{" "}
                  {p.type === "COMPLETE"
                    ? "todas as disciplinas"
                    : `${p._count.disciplines} disciplina(s)`}
                </p>
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
