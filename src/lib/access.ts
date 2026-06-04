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

export type ScopeDiscipline = { id: string; name: string };
export type ScopeModule = {
  id: string;
  name: string;
  disciplines: ScopeDiscipline[];
};

// Âmbito de simulação de um acesso: licença + módulos/disciplinas autorizados.
export type AccessScope = {
  accessId: string;
  packageId: string | null;
  packageName: string | null;
  licenseId: string;
  licenseName: string;
  licenseCode: string;
  specialtyName: string;
  endDate: Date;
  passingScore: number;
  standardExamQuestionCount: number;
  standardExamDurationMinutes: number;
  maxSimulationsPerDiscipline: number | null;
  detailedFeedback: boolean;
  modules: ScopeModule[];
  disciplineIds: string[];
};

// Resolve, para cada acesso activo, os módulos e disciplinas a que o utilizador
// pode aceder. Pacote COMPLETO => todas as disciplinas da licença; PARCIAL =>
// apenas as disciplinas explícitas do acesso.
export async function getSimulationScopes(
  userId: string,
): Promise<AccessScope[]> {
  const accesses = await getActiveAccesses(userId);
  const scopes: AccessScope[] = [];

  for (const access of accesses) {
    const allowedIds =
      access.disciplines.length > 0
        ? new Set(access.disciplines.map((d) => d.id))
        : null; // null => todas as disciplinas da licença

    const modules = await prisma.module.findMany({
      where: { licenseId: access.licenseId },
      orderBy: { order: "asc" },
      include: {
        disciplines: {
          orderBy: { order: "asc" },
          select: { id: true, name: true },
        },
      },
    });

    const scopeModules: ScopeModule[] = [];
    const disciplineIds: string[] = [];
    for (const mod of modules) {
      const disciplines = mod.disciplines.filter(
        (d) => allowedIds === null || allowedIds.has(d.id),
      );
      if (disciplines.length === 0) continue;
      for (const d of disciplines) disciplineIds.push(d.id);
      scopeModules.push({ id: mod.id, name: mod.name, disciplines });
    }

    scopes.push({
      accessId: access.id,
      packageId: access.packageId,
      packageName: access.package?.name ?? null,
      licenseId: access.licenseId,
      licenseName: access.license.name,
      licenseCode: access.license.code,
      specialtyName: access.license.specialty.name,
      endDate: access.endDate,
      passingScore: access.license.passingScore,
      standardExamQuestionCount: access.license.standardExamQuestionCount,
      standardExamDurationMinutes: access.license.standardExamDurationMinutes,
      maxSimulationsPerDiscipline:
        access.package?.maxSimulationsPerDiscipline ?? null,
      detailedFeedback: access.package?.detailedFeedback ?? false,
      modules: scopeModules,
      disciplineIds,
    });
  }

  return scopes;
}

// Devolve o âmbito de um acesso específico (ou null se não for válido).
export async function getAccessScope(
  userId: string,
  accessId: string,
): Promise<AccessScope | null> {
  const scopes = await getSimulationScopes(userId);
  return scopes.find((s) => s.accessId === accessId) ?? null;
}

// Lança erro se o utilizador tentar usar disciplinas não adquiridas.
// Regra crítica (7.2): o sistema impede tecnicamente disciplinas fora do acesso.
export async function assertDisciplinesAllowed(
  userId: string,
  disciplineIds: string[],
): Promise<void> {
  const allowed = await getAccessibleDisciplineIds(userId);
  const forbidden = disciplineIds.filter((id) => !allowed.has(id));
  if (forbidden.length > 0) {
    throw new Error("Tentativa de aceder a disciplinas não autorizadas.");
  }
}
