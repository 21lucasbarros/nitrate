import type { UserSummary } from "./user";

// Espelha Report.TargetType e Report.Reason do backend
export type ReportTarget =
  | "USER"
  | "REVIEW"
  | "SERIES_REVIEW"
  | "REVIEW_COMMENT"
  | "SERIES_REVIEW_COMMENT"
  | "LIST"
  | "LIST_COMMENT";

export type ReportReason = "SPAM" | "HARASSMENT" | "HATE" | "SEXUAL" | "VIOLENCE" | "SPOILER" | "OTHER";

export const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: "SPAM", label: "Spam ou propaganda" },
  { id: "HARASSMENT", label: "Assédio ou bullying" },
  { id: "HATE", label: "Discurso de ódio" },
  { id: "SEXUAL", label: "Conteúdo sexual" },
  { id: "VIOLENCE", label: "Violência ou ameaça" },
  { id: "SPOILER", label: "Spoiler sem aviso" },
  { id: "OTHER", label: "Outro motivo" },
];

/** o que é denunciado: o perfil (pelo @) ou uma review, lista ou comentário (pelo id) */
export type ReportSubject = { type: "USER"; username: string } | { type: Exclude<ReportTarget, "USER">; id: number };

// Espelha AdminReportDTO
export interface AdminReport {
  id: number;
  type: ReportTarget;
  targetId: number;
  reason: ReportReason;
  details: string | null;
  snapshot: string | null; // cópia do texto na hora da denúncia
  path: string | null; // endereço no site
  status: "OPEN" | "DISMISSED" | "REMOVED";
  createdAt: string;
  resolvedAt: string | null;
  reporter: UserSummary;
  reportedUser: UserSummary;
}
