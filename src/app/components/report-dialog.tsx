"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircleIcon, FlagIcon, WarningIcon } from "@phosphor-icons/react";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { report } from "@/lib/services/report-service";
import { REPORT_REASONS, type ReportReason, type ReportSubject } from "@/lib/types/report";
import { Modal } from "./ui/modal";

const DETAILS_MAX = 500;

// o que aparece no título: "Denunciar review", "Denunciar comentário"...
const NOUNS: Record<ReportSubject["type"], string> = {
  USER: "perfil",
  REVIEW: "review",
  SERIES_REVIEW: "registro",
  REVIEW_COMMENT: "comentário",
  SERIES_REVIEW_COMMENT: "comentário",
  LIST: "lista",
  LIST_COMMENT: "comentário",
};

/** modal de denúncia: o motivo, detalhes opcionais (obrigatórios em "Outro motivo") e o envio para o admin */
export function ReportDialog({ subject, open, onClose }: {
  subject: ReportSubject;
  open: boolean;
  onClose: () => void;
}) {
  const { status } = useAuth();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const noun = NOUNS[subject.type];
  const needsDetails = reason === "OTHER" && !details.trim();

  const close = () => {
    onClose();
    setReason(null);
    setDetails("");
    setSent(false);
    setError(null);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason || needsDetails) return;
    setBusy(true);
    setError(null);
    try {
      await report(subject, reason, details);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível enviar a denúncia. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} label={`Denunciar ${noun}`} size="narrow">
      {status !== "authenticated" ? (
        <div className="pr-10">
          <h2 className="text-lg font-semibold">Denunciar {noun}</h2>
          <p className="mt-2 text-sm text-brand-slate leading-relaxed">
            <Link
              href={`/sign-in?redirect=${encodeURIComponent(typeof window === "undefined" ? "/" : window.location.pathname)}`}
              className="font-semibold text-foreground hover:text-brand-orange"
            >
              Entre
            </Link>{" "}
            para denunciar.
          </p>
        </div>
      ) : sent ? (
        <div className="flex flex-col gap-4">
          <div className="pr-10">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <CheckCircleIcon size={20} weight="fill" className="text-brand-emerald" /> Denúncia enviada
            </h2>
            <p className="mt-2 text-sm text-brand-slate leading-relaxed">
              Obrigado por avisar. A equipe do Nitrate vai revisar em até 24 horas e remover o que violar os termos de uso.
              {subject.type === "USER" && " Se não quiser mais ver este perfil, você também pode bloqueá-lo."}
            </p>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={close}
              className="px-4 py-2 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:bg-brand-btn/90 transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-5">
          <div className="pr-10">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <FlagIcon size={20} className="text-brand-crimson" /> Denunciar {noun}
            </h2>
            <p className="mt-2 text-sm text-brand-slate leading-relaxed">
              Só a equipe do Nitrate vê a denúncia; quem foi denunciado não fica sabendo quem denunciou.
            </p>
          </div>

          <fieldset className="flex flex-col gap-1">
            <legend className="mb-2 text-sm text-brand-slate">Qual é o problema?</legend>
            {REPORT_REASONS.map((option) => (
              <label
                key={option.id}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer text-sm transition-colors ${
                  reason === option.id ? "bg-foreground/[0.07] text-foreground" : "text-foreground/85 hover:bg-foreground/[0.04]"
                }`}
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={option.id}
                  checked={reason === option.id}
                  onChange={() => setReason(option.id)}
                  className="accent-brand-orange"
                />
                {option.label}
              </label>
            ))}
          </fieldset>

          <label className="flex flex-col gap-2">
            <span className="text-sm text-brand-slate">
              Detalhes {reason === "OTHER" ? "" : <span className="text-brand-slate/60">(opcional)</span>}
            </span>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={DETAILS_MAX}
              rows={3}
              placeholder="Conte o que aconteceu"
              className="w-full px-3 py-2.5 bg-transparent border border-foreground/15 rounded-md text-sm text-foreground placeholder:text-brand-slate/50 focus:outline-none focus:border-brand-blue focus:ring-1 focus:ring-brand-blue resize-y"
            />
          </label>

          {error && (
            <p role="alert" className="flex items-center gap-2 text-sm text-brand-crimson">
              <WarningIcon size={16} /> {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={close} className="px-4 py-2 rounded-md text-sm text-brand-slate hover:text-foreground">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!reason || needsDetails || busy}
              className="px-4 py-2 rounded-md bg-brand-crimson text-background text-sm font-semibold hover:bg-brand-crimson/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {busy ? "Enviando…" : "Enviar denúncia"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** botão discreto com a bandeira que abre o modal (comentários, reviews, listas) */
export function ReportButton({ subject, label, className = "" }: {
  subject: ReportSubject;
  /** texto ao lado da bandeira; sem ele, só o ícone (com o título e o aria-label) */
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const title = `Denunciar ${NOUNS[subject.type]}`;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label ? undefined : title}
        title={title}
        className={`inline-flex items-center gap-1.5 text-brand-slate/50 hover:text-brand-crimson transition-colors ${className}`}
      >
        <FlagIcon size={15} />
        {label && <span className="text-xs">{label}</span>}
      </button>
      <ReportDialog subject={subject} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
