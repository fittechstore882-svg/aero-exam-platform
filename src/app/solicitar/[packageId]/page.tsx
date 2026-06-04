import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { Badge, Card } from "@/components/ui";
import { formatCurrency } from "@/lib/format";
import { PACKAGE_TIER_LABELS, PACKAGE_TYPE_LABELS } from "@/lib/constants";
import { RequestForm } from "./request-form";

export default async function RequestPackagePage({
  params,
}: {
  params: Promise<{ packageId: string }>;
}) {
  const { packageId } = await params;
  const [pkg, user] = await Promise.all([
    prisma.package.findUnique({
      where: { id: packageId },
      include: { license: { include: { specialty: true } } },
    }),
    getCurrentUser(),
  ]);

  if (!pkg || !pkg.active) notFound();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <Link href="/#planos" className="text-sm text-sky-600 hover:underline">
          ← Voltar aos planos
        </Link>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">Solicitar pacote</h1>
        <p className="mt-1 text-sm text-slate-500">
          Preencha o formulário e o administrador entrará em contacto para concluir o
          pagamento.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card className="h-fit p-6">
            <div className="flex items-center justify-between">
              <Badge color="sky">{PACKAGE_TIER_LABELS[pkg.tier]}</Badge>
              <span className="text-xs text-slate-400">
                {PACKAGE_TYPE_LABELS[pkg.type]}
              </span>
            </div>
            <h2 className="mt-3 text-lg font-semibold text-slate-900">{pkg.name}</h2>
            <p className="text-sm text-slate-500">
              {pkg.license.specialty.name} · {pkg.license.name} ({pkg.license.code})
            </p>
            <div className="mt-4 text-2xl font-bold text-slate-900">
              {formatCurrency(pkg.price.toString(), pkg.currency)}
            </div>
            <p className="text-sm text-slate-500">Validade: {pkg.validityDays} dias</p>
          </Card>

          <RequestForm
            packageId={pkg.id}
            defaultName={user?.name}
            defaultEmail={user?.email}
            defaultPhone={user?.phone ?? undefined}
          />
        </div>
      </main>
    </>
  );
}
