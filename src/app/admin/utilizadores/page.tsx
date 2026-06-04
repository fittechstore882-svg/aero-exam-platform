import { prisma } from "@/lib/prisma";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export default async function UsersPage() {
  const users = await prisma.user.findMany({
    include: {
      _count: { select: { requests: true } },
      accesses: {
        where: { active: true, endDate: { gt: new Date() } },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <PageHeader title="Utilizadores" description="Candidatos e administradores." />

      {users.length === 0 ? (
        <EmptyState>Ainda não há utilizadores.</EmptyState>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Papel</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Pedidos</th>
                <th className="px-4 py-3">Registo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const active = u.accesses.length > 0;
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge color={u.role === "ADMIN" ? "violet" : "slate"}>
                        {ROLE_LABELS[u.role]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge color={active ? "green" : "amber"}>
                        {active ? "Activo" : "Passivo"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u._count.requests}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
