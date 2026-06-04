import { prisma } from "@/lib/prisma";
import { createModule } from "@/actions/admin";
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

export default async function ModulesPage() {
  const [licenses, modules] = await Promise.all([
    prisma.license.findMany({
      where: { active: true },
      include: { specialty: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.module.findMany({
      include: {
        license: { include: { specialty: true } },
        _count: { select: { disciplines: true } },
      },
      orderBy: [{ licenseId: "asc" }, { order: "asc" }],
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Módulos"
        description="Agrupamento de disciplinas dentro de uma licença."
      />

      <Card className="mb-6 p-5">
        <h2 className="mb-4 font-semibold text-slate-900">Novo módulo</h2>
        {licenses.length === 0 ? (
          <p className="text-sm text-slate-500">Crie primeiro uma licença.</p>
        ) : (
          <form action={createModule} className="grid gap-4 sm:grid-cols-2">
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
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" required placeholder="Módulo 1 ou Hidráulica" />
            </div>
            <div>
              <Label htmlFor="order">Ordem</Label>
              <Input id="order" name="order" type="number" defaultValue={0} />
            </div>
            <div>
              <Label htmlFor="description">Descrição (opcional)</Label>
              <Textarea id="description" name="description" rows={1} />
            </div>
            <div className="sm:col-span-2">
              <SubmitButton>Adicionar</SubmitButton>
            </div>
          </form>
        )}
      </Card>

      {modules.length === 0 ? (
        <EmptyState>Ainda não há módulos.</EmptyState>
      ) : (
        <Card className="divide-y divide-slate-100">
          {modules.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900">{m.name}</span>
                  <Badge color="sky">
                    {m.license.specialty.name} · {m.license.code}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {m._count.disciplines} disciplina(s)
                  {m.description ? ` · ${m.description}` : ""}
                </p>
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
