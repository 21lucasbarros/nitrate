import { apiFetch } from "../api-client";
import type { ReportReason, ReportSubject } from "../types/report";

/** denunciar de novo o que já foi denunciado (e ainda espera o admin) não duplica */
export function report(subject: ReportSubject, reason: ReportReason, details: string): Promise<void> {
  return apiFetch<void>("/reports", {
    method: "POST",
    body: JSON.stringify({
      type: subject.type,
      ...(subject.type === "USER" ? { username: subject.username } : { targetId: subject.id }),
      reason,
      details: details.trim() || null,
    }),
  });
}
