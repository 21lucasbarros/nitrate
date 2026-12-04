"use client";

import { useState } from "react";
import { CircleNotchIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react";

import { authIconClass, authInputClass } from "@/app/components/auth-shell";
import { ApiError } from "@/lib/api-client";
import { resendVerification } from "@/lib/services/auth-service";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * "Reenviar link" da confirmação de e-mail. Sem o e-mail (no login dá para entrar pelo username),
 * pede o endereço antes. O backend responde 204 com ou sem conta pendente, então a mensagem é a mesma.
 */
export function ResendVerification({ email }: { email: string | null }) {
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error" | "limited">("idle");

  const target = (email ?? typed).trim();
  const valid = EMAIL_PATTERN.test(target);

  const send = async () => {
    if (!valid || status === "sending") return;
    setStatus("sending");
    try {
      await resendVerification(target);
      setStatus("sent");
    } catch (error) {
      setStatus(error instanceof ApiError && error.status === 429 ? "limited" : "error");
    }
  };

  if (status === "sent") {
    return (
      <p className="text-sm text-brand-slate/80 font-light leading-relaxed">
        Se houver uma conta esperando confirmação, o link novo já está a caminho de{" "}
        <strong className="font-medium text-foreground break-all">{target}</strong>. Olhe também a caixa de spam.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {email === null && (
        <div className="group relative">
          <div className={authIconClass}>
            <EnvelopeSimpleIcon size={20} />
          </div>
          <input
            type="email"
            autoComplete="email"
            placeholder="O e-mail da sua conta"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setStatus("idle");
            }}
            className={`${authInputClass} pr-4`}
          />
        </div>
      )}
      <button
        type="button"
        onClick={send}
        disabled={!valid || status === "sending"}
        className="self-start inline-flex items-center gap-2 text-sm font-medium text-brand-blue hover:text-brand-blue/80 disabled:opacity-60 transition-colors"
      >
        {status === "sending" && <CircleNotchIcon size={16} className="animate-spin" />}
        Reenviar link de confirmação
      </button>
      {status === "error" && <p className="text-xs text-red-500">Não foi possível reenviar agora. Tente novamente.</p>}
      {status === "limited" && (
        <p className="text-xs text-red-500">Muitos pedidos em pouco tempo. Espere um pouco e tente de novo.</p>
      )}
    </div>
  );
}
