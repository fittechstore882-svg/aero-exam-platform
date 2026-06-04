import { prisma } from "@/lib/prisma";
import { activateRequest, updateRequestStatus } from "@/actions/admin";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Select,
} from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { REQUEST_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

const statusColor: Record<string, "amber" | "sky" | "green" | "red"> = {
  PENDING: "amber",
  CONTACTED: "sky",
  PROOF_SUBMITTED: "sky",
  ACTIVATED: "green",
  REJECTED: "red",
};

export default async function RequestsPage() {
  const requests = await prisma.packageRequest.findMany({
    include: {
      package: true,
      license: { include: { specialty: true } },
      user: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <PageHeader
        title="Pedidos de pacote"
        description="Confirme pagamentos e active acessos dos candidatos."
      />

      {requests.length === 0 ? (
        <EmptyState>Ainda não há pedidos.</EmptyState>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <Card key={req.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{req.fullName}</span>
                    <Badge color={statusColor[req.status] ?? "slate"}>
                      {REQUEST_STATUS_LABELS[req.status]}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600">
                    {req.email} · {req.phone}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {req.package?.name ?? "—"}
                    {req.license ? ` · ${req.license.specialty.name} · ${req.license.code}` : ""}
                  </p>
                  {req.message && (
                    <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-600">
                      {req.message}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-400">
                    {formatDateTime(req.createdAt)}
                    {req.user ? " · conta registada" : " · sem conta associada"}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <form action={updateRequestStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={req.id} />
                    <Select name="status" defaultValue={req.status} className="text-sm">
                      {Object.entries(REQUEST_STATUS_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </Select>
                    <Button type="submit" variant="secondary">
                      Guardar
                    </Button>
                  </form>

                  <form action={activateRequest}>
                    <input type="hidden" name="id" value={req.id} />
                    <SubmitButton
                      className="w-full"
                      disabled={!req.user || req.status === "ACTIVATED"}
                      pendingText="A activar..."
                    >
                      {req.status === "ACTIVATED" ? "Acesso activado" : "Confirmar e activar"}
                    </SubmitButton>
                  </form>
                  {!req.user && (
                    <p className="max-w-[14rem] text-xs text-amber-600">
                      O candidato precisa de ter conta registada com este email para
                      activar o acesso.
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
