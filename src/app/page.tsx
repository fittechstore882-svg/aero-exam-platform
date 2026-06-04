import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/site-header";
import { Badge, Card, LinkButton } from "@/components/ui";
import { formatCurrency } from "@/lib/format";
import {
  PACKAGE_TIER_LABELS,
  PACKAGE_TYPE_LABELS,
} from "@/lib/constants";

const tierColor: Record<string, "slate" | "sky" | "violet"> = {
  BASIC: "slate",
  INTERMEDIATE: "sky",
  PREMIUM: "violet",
};

const steps = [
  { n: 1, t: "Crie a sua conta", d: "Registo gratuito em segundos." },
  { n: 2, t: "Solicite um pacote", d: "Escolha a licença e o pacote pretendido." },
  { n: 3, t: "Efectue o pagamento", d: "Transferência, depósito ou Multicaixa Express." },
  { n: 4, t: "Acesso activado", d: "O administrador confirma e liberta o acesso." },
];

export default async function HomePage() {
  const packages = await prisma.package.findMany({
    where: { active: true, license: { active: true } },
    include: {
      license: { include: { specialty: true } },
      _count: { select: { disciplines: true } },
    },
    orderBy: [{ tier: "asc" }, { price: "asc" }],
  });

  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-b from-sky-50 to-slate-50">
          <div className="mx-auto max-w-6xl px-4 py-20 text-center">
            <Badge color="sky">Exames teóricos aeronáuticos</Badge>
            <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Prepare-se para o seu exame aeronáutico com simulações realistas
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
              Simule exames teóricos para licenças e qualificações — PPL, CPL, ATPL,
              IR e Type Rating — com questões reais, materiais permitidos e relatórios
              de desempenho detalhados.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <LinkButton href="/register">Começar agora</LinkButton>
              <LinkButton href="#planos" variant="secondary">
                Ver planos
              </LinkButton>
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-2xl font-bold text-slate-900">
            Como funciona
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <Card key={s.n} className="p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-lg font-bold text-sky-700">
                  {s.n}
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">{s.t}</h3>
                <p className="mt-1 text-sm text-slate-500">{s.d}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Planos */}
        <section id="planos" className="bg-white py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-center text-2xl font-bold text-slate-900">
              Planos disponíveis
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-slate-500">
              Escolha o pacote adequado ao seu perfil. O acesso é activado após
              confirmação do pagamento.
            </p>

            {packages.length === 0 ? (
              <div className="mx-auto mt-10 max-w-md rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                Ainda não há pacotes publicados. Volte em breve.
              </div>
            ) : (
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {packages.map((pkg) => (
                  <Card key={pkg.id} className="flex flex-col p-6">
                    <div className="flex items-center justify-between">
                      <Badge color={tierColor[pkg.tier] ?? "slate"}>
                        {PACKAGE_TIER_LABELS[pkg.tier]}
                      </Badge>
                      <span className="text-xs text-slate-400">
                        {PACKAGE_TYPE_LABELS[pkg.type]}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-slate-900">
                      {pkg.name}
                    </h3>
                    <p className="text-sm text-slate-500">
                      {pkg.license.specialty.name} · {pkg.license.code}
                    </p>
                    {pkg.description && (
                      <p className="mt-2 text-sm text-slate-600">{pkg.description}</p>
                    )}

                    <div className="mt-4 text-3xl font-bold text-slate-900">
                      {formatCurrency(pkg.price.toString(), pkg.currency)}
                    </div>
                    <p className="text-sm text-slate-500">
                      Validade: {pkg.validityDays} dias
                    </p>

                    <ul className="mt-4 space-y-2 text-sm text-slate-600">
                      <li>
                        ✓{" "}
                        {pkg.type === "COMPLETE"
                          ? "Todas as disciplinas da licença"
                          : `${pkg._count.disciplines} disciplina(s) incluída(s)`}
                      </li>
                      <li>
                        ✓{" "}
                        {pkg.maxSimulationsPerDiscipline
                          ? `${pkg.maxSimulationsPerDiscipline} simulações por disciplina`
                          : "Simulações ilimitadas"}
                      </li>
                      <li className={pkg.detailedFeedback ? "" : "text-slate-300 line-through"}>
                        {pkg.detailedFeedback ? "✓" : "✕"} Feedback detalhado
                      </li>
                      <li className={pkg.advancedHistory ? "" : "text-slate-300 line-through"}>
                        {pkg.advancedHistory ? "✓" : "✕"} Histórico avançado
                      </li>
                    </ul>

                    <div className="mt-6">
                      <LinkButton href={`/solicitar/${pkg.id}`} className="w-full">
                        Solicitar pacote
                      </LinkButton>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} AeroExam. Todos os direitos reservados.</p>
          <p>
            <Link href="/login" className="hover:text-slate-900">
              Área do candidato
            </Link>
          </p>
        </div>
      </footer>
    </>
  );
}
