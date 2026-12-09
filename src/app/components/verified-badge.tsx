"use client";

import { useState } from "react";
import { SealCheckIcon } from "@phosphor-icons/react";

/**
 * Selo de verificado da conta oficial do Nitrate: um selo laranja (a cor da marca) com o
 * check vazado, sobre um disco do fundo para o check continuar legível em qualquer imagem.
 * No hover, no foco ou no toque, explica o que é o selo.
 * Só é renderizado quando isOfficialProfile() confirma o @; não faz parte dos selos do admin.
 */
export function VerifiedBadge({ size = 20, className = "" }: { size?: number; className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span className={`group/verified relative inline-flex ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        aria-label="Perfil verificado: esta é a conta oficial do Nitrate"
        aria-expanded={open}
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-background text-brand-orange cursor-help"
      >
        <SealCheckIcon size={size} weight="fill" aria-hidden="true" />
      </button>
      {/* dentro do título do perfil: o tamanho e o peso da fonte são fixados aqui */}
      <span
        role="tooltip"
        className={`pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-64 -translate-x-1/2 rounded-md bg-background px-3 py-2.5 text-left text-xs font-normal leading-snug tracking-normal text-foreground shadow-lg ring-1 ring-foreground/10 transition-opacity group-hover/verified:opacity-100 group-focus-within/verified:opacity-100 ${open ? "opacity-100" : "opacity-0"}`}
      >
        <span className="flex items-center gap-1.5 text-[13px] font-semibold">
          <SealCheckIcon size={14} weight="fill" className="text-brand-orange" aria-hidden="true" />
          Perfil verificado
        </span>
        <span className="mt-1 block text-brand-slate">
          Esta é a conta oficial do Nitrate. As listas com este selo são feitas pela equipe do Nitrate.
        </span>
      </span>
    </span>
  );
}
