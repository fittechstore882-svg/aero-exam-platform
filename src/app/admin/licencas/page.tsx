import { prisma } from "@/lib/prisma";
import { createLicense } from "@/actions/admin";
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

export default async function LicensesPage() {
  const [specialties, licenses] = await Promise.all([
    prisma.specialty.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.license.findMany({
      include: {
        specialty: true,
        _count: { select: { modules: true, packages: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Licenças / Qualificações"
        description="PPL, CPL, ATPL, IR, Type Rating... associadas a cada especialidade."
      />

      <Card className="mb-6 p-5">
        <h2 className="mb-4 font-semibold text-slate-900">Nova licença</h2>
        {specialties.length === 0 ? (
          <p className="text-sm text-slate-500">
            Crie primeiro uma especialidade.
          </p>
        ) : (
          <form action={createLicense} className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="specialtyId">Especialidade</Label>
              <Select id="specialtyId" name="specialtyId" required>
                {specialties.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" required placeholder="Licença de Piloto Privado" />
            </div>
            <div>
              <Label htmlFor="code">Código</Label>
              <Input id="code" name="code" required placeholder="PPL" />
            </div>
            <div>
              <Label htmlFor="passingScore">Nota mínima (%)</Label>
              <Input id="passingScore" name="passingScore" type="number" defaultValue={75} min={0} max={100} />
            </div>
            <div>
              <Label htmlFor="standardExamQuestionCount">Nº questões (exame padrão)</Label>
              <Input id="standardExamQuestionCount" name="standardExamQuestionCount" type="number" defaultValue={40} min={1} />
            </div>
            <div>
              <Label htmlFor="standardExamDurationMinutes">Duração (min)</Label>
              <Input id="standardExamDurationMinutes" name="standardExamDurationMinutes" type="number" defaultValue={60} min={1} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="description">Descrição (opcional)</Label>
              <Textarea id="description" name="description" rows={1} />
            </div>
            <div className="sm:col-span-2">
              <SubmitButton>Adicionar</SubmitButton>
            </div>
          </form>
        )}
      </Card>

      {licenses.length === 0 ? (
        <EmptyState>Ainda não há licenças.</EmptyState>
      ) : (
        <Card className="divide-y divide-slate-100">
          {licenses.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900">
                    {l.name} ({l.code})
                  </span>
                  <Badge color="sky">{l.specialty.name}</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {l._count.modules} módulo(s) · {l._count.packages} pacote(s) · nota mín.
                  {" "}
                  {l.passingScore}% · exame padrão {l.standardExamQuestionCount}q/
                  {l.standardExamDurationMinutes}min
                </p>
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
