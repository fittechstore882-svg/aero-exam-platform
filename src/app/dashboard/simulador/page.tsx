import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getSimulationScopes } from "@/lib/access";
import { EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { SimulatorSetup } from "./simulator-setup";

export default async function SimuladorPage() {
  const user = await requireUser();
  const scopes = await getSimulationScopes(user.id);

  return (
    <>
      <PageHeader
        title="Simulador de exames"
        description="Escolha um acesso e configure a sua simulação."
        action={
          <LinkButton href="/dashboard" variant="secondary">
            Voltar
          </LinkButton>
        }
      />

      {scopes.length === 0 ? (
        <EmptyState>
          Não tem acessos activos. {" "}
          <Link href="/#planos" className="text-sky-600 hover:underline">
            Solicite um pacote
          </Link>{" "}
          para aceder aos simuladores.
        </EmptyState>
      ) : (
        <SimulatorSetup scopes={scopes} />
      )}
    </>
  );
}
