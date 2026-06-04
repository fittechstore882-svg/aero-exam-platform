import { prisma } from "@/lib/prisma";

// Um acesso é válido se estiver activo e ainda dentro da validade.
export async function getActiveAccesses(userId: string) {
  return prisma.access.findMany({
    where: { userId, active: true, endDate: { gt: new Date() } },
    include: {
      license: { include: { specialty: true } },
      package: true,
      disciplines: true,
    },
    orderBy: { endDate: "desc" },
  });
}

// Estado do utilizador: ACTIVO se tiver pelo menos um acesso válido, senão PASSIVO.
export async function isUserActive(userId: string): Promise<boolean> {
  const count = await prisma.access.count({
    where: { userId, active: true, endDate: { gt: new Date() } },
  });
  return count > 0;
}

// Conjunto de disciplinas a que o utilizador tem acesso (intersecção conteúdo × tempo × perfil).
// Para acessos sem disciplinas explícitas (pacote COMPLETO) inclui todas as disciplinas da licença.
export async function getAccessibleDisciplineIds(
  userId: string,
): Promise<Set<string>> {
  const accesses = await getActiveAccesses(userId);
  const ids = new Set<string>();

  for (const access of accesses) {
    if (access.disciplines.length > 0) {
      for (const d of access.disciplines) ids.add(d.id);
    } else {
      // Pacote completo: todas as disciplinas da licença
      const disciplines = await prisma.discipline.findMany({
        where: { module: { licenseId: access.licenseId } },
        select: { id: true },
      });
      for (const d of disciplines) ids.add(d.id);
    }
  }

  return ids;
}

// Verifica se o utilizador pode aceder a um conjunto de disciplinas.
export async function canAccessDisciplines(
  userId: string,
  disciplineIds: string[],
): Promise<boolean> {
  const allowed = await getAccessibleDisciplineIds(userId);
  return disciplineIds.every((id) => allowed.has(id));
}
