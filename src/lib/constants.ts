// Rótulos em português para os enums do domínio.

export const ROLE_LABELS: Record<string, string> = {
  CANDIDATE: "Candidato",
  ADMIN: "Administrador",
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  EASY: "Fácil",
  MEDIUM: "Médio",
  HARD: "Difícil",
};

export const PACKAGE_TYPE_LABELS: Record<string, string> = {
  COMPLETE: "Completo",
  PARTIAL: "Por módulo/disciplina",
};

export const PACKAGE_TIER_LABELS: Record<string, string> = {
  BASIC: "Básico",
  INTERMEDIATE: "Intermédio",
  PREMIUM: "Premium",
};

export const REQUEST_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendente",
  CONTACTED: "Contactado",
  PROOF_SUBMITTED: "Comprovativo enviado",
  ACTIVATED: "Activado",
  REJECTED: "Recusado",
};

export const EXAM_TYPE_LABELS: Record<string, string> = {
  STANDARD: "Exame padrão",
  SPECIAL: "Exame especial",
};

export const MATERIAL_TYPE_LABELS: Record<string, string> = {
  CHART: "Carta aeronáutica",
  MANUAL: "Manual técnico",
  TABLE: "Tabela de performance",
  DOCUMENT: "Documento",
  OTHER: "Outro",
};

export const OPTION_KEYS = ["A", "B", "C", "D"] as const;
