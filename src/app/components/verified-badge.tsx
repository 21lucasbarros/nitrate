import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr";

/**
 * Selo de verificado da conta oficial do Nitrate: um selo laranja (a cor da marca) com o
 * check vazado, sobre um disco do fundo para o check continuar legível em qualquer imagem.
 * Só é renderizado quando isOfficialProfile() confirma o @; não faz parte dos selos do admin.
 */
export function VerifiedBadge({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label="Perfil verificado do Nitrate"
      title="Perfil verificado do Nitrate"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-background text-brand-orange ${className}`}
    >
      <SealCheckIcon size={size} weight="fill" aria-hidden="true" />
    </span>
  );
}
