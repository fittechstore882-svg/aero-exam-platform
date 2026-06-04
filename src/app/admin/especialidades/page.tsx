import { prisma } from "@/lib/prisma";
import { createSpecialty, toggleSpecialty } from "@/actions/admin";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  PageHeader,
  Textarea,
} from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export default async function SpecialtiesPage() {
  const specialties = await prisma.specialty.findMany({
    include: { _count: { select: { licenses: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <>
      <PageHeader
        title="Especialidades"
        description="Categorias profissionais aeronáuticas (Piloto, Manutenção, PNC, ATC...)."
      />

      <Card className="mb-6 p-5">
        <h2 className="mb-4 font-semibold text-slate-900">Nova especialidade</h2>
        <form action={createSpecialty} className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" required placeholder="Ex: Piloto" />
          </div>
          <div>
            <Label htmlFor="description">Descrição (opcional)</Label>
            <Textarea id="description" name="description" rows={1} />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton>Adicionar</SubmitButton>
          </div>
        </form>
      </Card>

      {specialties.length === 0 ? (
        <EmptyState>Ainda não há especialidades.</EmptyState>
      ) : (
        <Card className="divide-y divide-slate-100">
          {specialties.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900">{s.name}</span>
                  <Badge color={s.active ? "green" : "slate"}>
                    {s.active ? "Activa" : "Inactiva"}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {s._count.licenses} licença(s){s.description ? ` · ${s.description}` : ""}
                </p>
              </div>
              <form action={toggleSpecialty}>
                <input type="hidden" name="id" value={s.id} />
                <Button type="submit" variant="secondary">
                  {s.active ? "Desactivar" : "Activar"}
                </Button>
              </form>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
