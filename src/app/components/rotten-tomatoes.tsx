import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import type { RottenTomatoes } from "@/lib/services/movie-service";
import { formatScore } from "./ui/rating-meter";

// o link vem da Trakt pela API: só abre se for a página do próprio Rotten Tomatoes
function safeRottenTomatoesUrl(url: string | null): string | null {
  return url?.startsWith("https://www.rottentomatoes.com/") ? url : null;
}

export function hasRottenTomatoes(rt: RottenTomatoes | undefined): rt is RottenTomatoes {
  return rt?.critics != null || rt?.audience != null;
}

/**
 * As duas notas do Rotten Tomatoes lado a lado: críticos (Tomatometer) e público (Popcornmeter).
 * Sem nenhuma das duas, não mostra nada. Os ícones são desenhos próprios, não o logo do site.
 */
export function RottenTomatoesScores({ rt, className = "" }: { rt: RottenTomatoes | undefined; className?: string }) {
  if (!hasRottenTomatoes(rt)) return null;
  const url = safeRottenTomatoesUrl(rt.url);

  const scores = (
    <>
      {rt.critics != null && (
        <span className="flex items-center gap-1.5" title={`Tomatometer: ${rt.critics}% das críticas são positivas`}>
          <TomatoIcon rotten={rt.criticsState === "rotten"} />
          <span className="font-medium tabular-nums text-foreground/90">{rt.critics}%</span>
          <span className="text-brand-slate">críticos</span>
        </span>
      )}
      {rt.audience != null && (
        <span className="flex items-center gap-1.5" title={`Popcornmeter: ${rt.audience}% do público gostou`}>
          <PopcornIcon spilled={rt.audienceState === "spilled"} />
          <span className="font-medium tabular-nums text-foreground/90">{rt.audience}%</span>
          <span className="text-brand-slate">público</span>
        </span>
      )}
    </>
  );

  const base = `flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`;
  return url ? (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Notas no Rotten Tomatoes (abre o site)"
      className={`${base} rounded-sm hover:opacity-80 transition-opacity`}
    >
      {scores}
    </a>
  ) : (
    <span className={base}>{scores}</span>
  );
}

/**
 * As notas de fora do Nitrate num cartão, abaixo da nota do Nitrate: críticos e público do Rotten
 * Tomatoes (com o veredito por extenso) e a do TMDB. Sem nenhuma delas, não mostra nada.
 */
export function OutsideRatings({ rottenTomatoes, tmdbRating }: { rottenTomatoes: RottenTomatoes | undefined; tmdbRating: number | null }) {
  const rt = hasRottenTomatoes(rottenTomatoes) ? rottenTomatoes : null;
  // 0 é o TMDB sem nenhum voto (título anunciado)
  if (!tmdbRating && !rt) return null;
  const url = safeRottenTomatoesUrl(rt?.url ?? null);

  return (
    <div className="rounded-md border border-foreground/10 p-5">
      <span className="text-xs uppercase tracking-[0.14em] text-brand-slate">Fora do Nitrate</span>
      <ul className="mt-4 flex flex-col gap-3.5 text-sm">
        {rt?.critics != null && (
          <li className="flex items-center gap-3">
            <TomatoIcon rotten={rt.criticsState === "rotten"} size={20} />
            <span className="flex-1 min-w-0">
              <span className="block text-foreground/90">Críticos</span>
              <span className="block text-xs text-brand-slate">{rt.criticsState === "rotten" ? "Rotten" : "Fresh"} no Rotten Tomatoes</span>
            </span>
            <span className="text-xl font-semibold tabular-nums">{rt.critics}%</span>
          </li>
        )}
        {rt?.audience != null && (
          <li className="flex items-center gap-3">
            <PopcornIcon spilled={rt.audienceState === "spilled"} size={20} />
            <span className="flex-1 min-w-0">
              <span className="block text-foreground/90">Público</span>
              <span className="block text-xs text-brand-slate">Popcornmeter</span>
            </span>
            <span className="text-xl font-semibold tabular-nums">{rt.audience}%</span>
          </li>
        )}
        {tmdbRating ? (
          <li className="flex items-center gap-3">
            <span className="w-5 shrink-0 text-center text-[9px] font-bold text-[#01b4e4]">TMDB</span>
            <span className="flex-1 text-foreground/90">The Movie Database</span>
            <span className="text-xl font-semibold tabular-nums">
              {formatScore(Math.round(tmdbRating * 10) / 10)}<span className="text-xs font-normal text-brand-slate">/10</span>
            </span>
          </li>
        ) : null}
      </ul>
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 pt-3 border-t border-foreground/10 flex items-center justify-between text-xs text-brand-slate hover:text-foreground transition-colors"
        >
          Ver no Rotten Tomatoes <ArrowSquareOutIcon size={13} />
        </a>
      )}
    </div>
  );
}

/** tomate inteiro (aprovado pela crítica) ou esmagado (reprovado) */
function TomatoIcon({ rotten, size = 15 }: { rotten: boolean; size?: number }) {
  return rotten ? (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path
        fill="#4CAF50"
        d="M8 2.2l1.2 2.6 2.7-1.4-.6 2.9 2.9.6-2.2 2 1.8 2.3-2.9.2.2 2.9L8.5 13l-1.8 2.3-.8-2.8-2.8.8.8-2.8L1.2 9.7l2.6-1.3-1.4-2.6 2.9.4L5.8 3.3l2 1.9z"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="9.2" r="6" fill="#E5402A" />
      <path fill="#3E9B45" d="M8 2.4l1 1.6 1.9-.6-.9 1.6 1.6 1-1.9.2L8 5.2 6.3 6.2l-1.9-.2 1.6-1-.9-1.6 1.9.6z" />
    </svg>
  );
}

/** balde de pipoca em pé (o público gostou) ou derramado (não gostou) */
function PopcornIcon({ spilled, size = 15 }: { spilled: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" className="shrink-0">
      <g transform={spilled ? "rotate(-70 8 9)" : undefined}>
        <circle cx="5.2" cy="4.6" r="2" fill="#F7D774" />
        <circle cx="8" cy="3.6" r="2.2" fill="#FBE59A" />
        <circle cx="10.8" cy="4.6" r="2" fill="#F7D774" />
        <path fill="#E5402A" d="M3 6h10l-1.3 8.6H4.3z" />
        <path fill="#F4F4F4" d="M6 6h1.4l.3 8.6H6.6zM8.6 6H10l-.6 8.6H8.3z" />
      </g>
    </svg>
  );
}
