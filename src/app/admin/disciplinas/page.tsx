import { prisma } from "@/lib/prisma";
import { createDiscipline } from "@/actions/admin";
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

export default async function DisciplinesPage() {
  const [modules, disciplines] = await Promise.all([
    prisma.module.findMany({
      include: { license: { include: { specialty: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.discipline.findMany({
      include: {
        module: { include: { license: true } },
        _count: { select: { questions: true } },
      },
      orderBy: [{ moduleId: "asc" }, { order: "asc" }],
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Disciplinas"
        description="Menor unidade de conhecimento (Meteorologia, Navegação, Hidráulica...)."
      />

      <Card className="mb-6 p-5">
        <h2 className="mb-4 font-semibold text-slate-900">Nova disciplina</h2>
        {modules.length === 0 ? (
          <p className="text-sm text-slate-500">Crie primeiro um módulo.</p>
        ) : (
          <form action={createDiscipline} className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="moduleId">Módulo</Label>
              <Select id="moduleId" name="moduleId" required>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.license.code} · {m.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" required placeholder="Meteorologia" />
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

      {disciplines.length === 0 ? (
        <EmptyState>Ainda não há disciplinas.</EmptyState>
      ) : (
        <Card className="divide-y divide-slate-100">
          {disciplines.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900">{d.name}</span>
                  <Badge color="violet">
                    {d.module.license.code} · {d.module.name}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">{d._count.questions} questão(ões)</p>
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
