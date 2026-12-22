import Link from "next/link";
import { ArrowsClockwiseIcon, ChatTextIcon, HeartIcon, TelevisionSimpleIcon } from "@phosphor-icons/react";
import type { MovieReview } from "@/lib/types/review";
import { seasonLabel, seriesBadgeLabel, type SeriesReview } from "@/types/series";
import { shortAgo } from "@/utils/format";
import { toRating } from "@/utils/rating";
import { seriesReviewHref } from "@/utils/series-link";
import { reviewHref } from "./review-card";
import { Avatar } from "./ui/avatar";
import { Poster } from "./ui/poster";
import { StarRating } from "./ui/star-rating";

/** um registro da fileira de atividade: filme ou série (que ganha o selo com o episódio) */
export type ActivityEntry =
  | { kind: "movie"; review: MovieReview }
  | { kind: "series"; review: SeriesReview };

/**
 * Pôster da atividade, com a legenda no formato de um comentário: a foto de quem viu à esquerda
 * e, ao lado, o nome e o tempo em cima e a nota embaixo. A legenda se ajusta à largura do card
 * (container query), não à da tela: estreito, a foto encolhe para a linha do nome e a nota desce
 * para a largura toda.
 */
export function ActivityPoster({ entry }: { entry: ActivityEntry }) {
  const { review } = entry;
  const { user } = review;
  const isSeries = entry.kind === "series";
  const title = isSeries ? entry.review.series.name : entry.review.movie.title;
  const posterPath = isSeries ? entry.review.series.posterPath : entry.review.movie.posterPath;
  const subtitle = isSeries ? seasonLabel(entry.review.seasonNumber, entry.review.episodeNumber) : entry.review.movie.releaseYear;
  const href = isSeries ? seriesReviewHref(entry.review) : reviewHref(entry.review);
  // só o primeiro nome: o completo cortava ("Beatriz Velardo Cor…"); ele fica no title
  const firstName = user.name.trim().split(/\s+/)[0] || user.username;
  const profile = { href: `/u/${user.username}`, title: `${user.name} (@${user.username})` };

  return (
    <li className="@container min-w-0">
      {/* o pôster abre o registro da pessoa (nota, review, curtidas), não a página do filme */}
      <Link
        href={href}
        aria-label={`${title}${isSeries ? `, ${subtitle}` : ""}, por ${user.name}`}
        className="group block"
      >
        <div className="relative rounded-md group-hover:ring-2 group-hover:ring-brand-orange group-focus-visible:ring-2 group-focus-visible:ring-brand-orange transition-shadow">
          <Poster title={title} posterPath={posterPath} sizes="(min-width: 640px) 180px, 30vw" />
          {/* pôster de série e de filme são iguais: o selo diz que é série e até onde a pessoa foi */}
          {isSeries && (
            <span className="pointer-events-none absolute left-1.5 top-1.5 flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums tracking-wide text-white ring-1 ring-inset ring-white/15 backdrop-blur-sm">
              <TelevisionSimpleIcon size={11} weight="bold" className="text-brand-orange" />
              {seriesBadgeLabel(entry.review)}
            </span>
          )}
          <TextBadge text={review.text} />
          {/* nem todo pôster tem o título legível: no hover ele aparece sobre um degradê */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-md bg-linear-to-t from-black/90 via-black/55 to-transparent px-2.5 pb-2.5 pt-10 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
            <p className="text-xs font-semibold leading-tight text-white line-clamp-2">{title}</p>
            {subtitle && <p className="mt-0.5 text-[11px] text-white/65">{subtitle}</p>}
          </div>
        </div>
      </Link>

      {/* largo: foto à esquerda ocupando as duas linhas. Estreito (pôster pequeno no celular ou em
          seis colunas apertadas): foto pequena na linha do nome e a nota na largura toda.
          Alturas fixas: com ou sem nota, as legendas da fileira ficam alinhadas */}
      <div className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-1.5 text-xs @min-[8.5rem]:gap-x-2 @min-[8.5rem]:gap-y-1">
        <Link
          href={profile.href}
          title={profile.title}
          className="rounded-full hover:ring-2 hover:ring-brand-orange transition-shadow @min-[8.5rem]:row-span-2 [&>*]:size-5 [&>*]:text-[10px] @min-[8.5rem]:[&>*]:size-8 @min-[8.5rem]:[&>*]:text-sm"
        >
          <Avatar name={user.name} username={user.username} avatar={user.avatar} size="sm" />
        </Link>
        {/* o nome tem prioridade: sem espaço, o tempo quebra para uma segunda linha, escondida */}
        <div className="h-4 flex flex-wrap items-center gap-x-1.5 overflow-hidden">
          <Link
            href={profile.href}
            title={profile.title}
            className="h-4 leading-4 min-w-0 max-w-full truncate font-medium text-foreground/85 hover:text-foreground transition-colors"
          >
            {firstName}
          </Link>
          <time dateTime={review.createdAt} className="h-4 leading-4 ml-auto shrink-0 tabular-nums text-brand-slate/60">
            {shortAgo(review.createdAt)}
          </time>
        </div>
        <div className="col-span-2 h-4 flex items-center gap-1.5 overflow-hidden [&>svg]:shrink-0 @min-[8.5rem]:col-span-1 @min-[8.5rem]:col-start-2">
          <Verdict entry={entry} />
        </div>
      </div>
    </li>
  );
}

/** nota (ou "assistiu"), curtida e reassistiu; a review escrita fica no selo do pôster */
function Verdict({ entry }: { entry: ActivityEntry }) {
  const { review } = entry;
  const rewatch = review.rewatch;
  // série sem nota: episódio se assiste, temporada ou série inteira se termina
  const watchedLabel = rewatch
    ? "reassistiu"
    : entry.kind === "series" && entry.review.episodeNumber === null ? "terminou" : "assistiu";
  return (
    <>
      {review.rating !== null ? (
        <StarRating rating={toRating(review.rating)} size={11} />
      ) : (
        <span className="text-brand-slate">{watchedLabel}</span>
      )}
      {review.liked && <HeartIcon size={12} weight="fill" className="text-brand-crimson" aria-label="Curtiu" />}
      {/* sem nota, o "reassistiu" já diz isso; no card estreito não cabe ao lado das estrelas e do coração */}
      {rewatch && review.rating !== null && (
        <ArrowsClockwiseIcon size={11} weight="bold" className="hidden @min-[10rem]:block text-brand-slate/60" aria-label="Reassistiu" />
      )}
    </>
  );
}

/**
 * Aviso de review escrita no canto de cima do pôster, para não disputar espaço com a nota.
 * No hover, uma etiqueta curta explica o ícone; o clique segue o pôster, que abre a review.
 */
function TextBadge({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  return (
    <span className="group/text absolute right-1.5 top-1.5 z-10">
      <span className="flex items-center justify-center rounded bg-black/75 p-1 text-white ring-1 ring-inset ring-white/15 backdrop-blur-sm transition-colors group-hover/text:bg-brand-orange group-hover/text:ring-brand-orange">
        <ChatTextIcon size={11} weight="fill" aria-label="Com review escrita" />
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full z-20 mt-1.5 translate-y-1 whitespace-nowrap rounded bg-background px-2 py-1 text-[11px] font-medium text-foreground opacity-0 shadow-lg shadow-black/50 ring-1 ring-foreground/10 transition-[opacity,translate] duration-150 group-hover/text:translate-y-0 group-hover/text:opacity-100"
      >
        Tem review
      </span>
    </span>
  );
}
