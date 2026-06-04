import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge, Card, PageHeader } from "@/components/ui";
import { REQUEST_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export default async function AdminDashboardPage() {
  const [
    users,
    activeAccesses,
    pendingRequests,
    questions,
    packages,
    recentRequests,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "CANDIDATE" } }),
    prisma.access.count({ where: { active: true, endDate: { gt: new Date() } } }),
    prisma.packageRequest.count({ where: { status: "PENDING" } }),
    prisma.question.count(),
    prisma.package.count({ where: { active: true } }),
    prisma.packageRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { package: true },
    }),
  ]);

  const stats = [
    { label: "Candidatos", value: users },
    { label: "Acessos activos", value: activeAccesses },
    { label: "Pedidos pendentes", value: pendingRequests },
    { label: "Questões", value: questions },
    { label: "Pacotes activos", value: packages },
  ];

  return (
    <>
      <PageHeader
        title="Painel administrativo"
        description="Visão geral da plataforma."
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Pedidos recentes</h2>
          <Link href="/admin/pedidos" className="text-sm text-sky-600 hover:underline">
            Ver todos
          </Link>
        </div>
        {recentRequests.length === 0 ? (
          <Card className="p-6 text-sm text-slate-500">Ainda não há pedidos.</Card>
        ) : (
          <Card className="divide-y divide-slate-100">
            {recentRequests.map((req) => (
              <div key={req.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">{req.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {req.package?.name ?? "—"} · {formatDate(req.createdAt)}
                  </p>
                </div>
                <Badge>{REQUEST_STATUS_LABELS[req.status]}</Badge>
              </div>
            ))}
          </Card>
        )}
      </div>
    </>
  );
}
