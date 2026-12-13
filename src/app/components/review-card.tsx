"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowsClockwiseIcon, EyeIcon, HeartIcon, WarningIcon } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getReviewEngagement, likeReview, unlikeReview } from "@/lib/services/review-service";
import type { MovieReview } from "@/lib/types/review";
import { toRating } from "@/utils/rating";
import { filmHref } from "@/utils/movie-link";
import { shortDate, timeAgo } from "@/utils/format";
import { StarRating } from "./ui/star-rating";
import { Poster } from "./ui/poster";
import { Avatar } from "./ui/avatar";
import { ReviewText } from "./ui/review-text";
import { TogetherWith, acceptedPartners } from "./together-with";
import { ReviewLikeButton } from "./review-like-button";

interface ReviewCardProps {
  review: MovieReview;
  /** esconde o pôster/título (ex.: na página do próprio filme) */
  hideMovie?: boolean;
  /** esconde o autor (ex.: no perfil, onde o autor é óbvio) */
  hideUser?: boolean;
  /** mostra só o começo do texto, com um link para a review completa */
  excerpt?: boolean;
  /** botão de curtir a review embaixo do texto (busca as curtidas de cada card) */
  likeable?: boolean;
  /** espaçamento do card (padrão: py-6) */
  className?: string;
}

// a partir deste tamanho o texto é cortado no modo resumo
const EXCERPT_LENGTH = 280;

export function reviewHref(review: MovieReview): string {
  return `/u/${review.user.username}/reviews/${review.id}`;
}

export function ReviewCard({ review, hideMovie = false, hideUser = false, excerpt = false, likeable = false, className = "py-6" }: ReviewCardProps) {
  const { movie, user } = review;
  const { user: me } = useAuth();
  const [revealed, setRevealed] = useState(false);
  // o autor sempre vê a própria review; os outros precisam pedir para ver
  const isOwn = me?.username === user.username;
  const hideText = review.spoiler && !isOwn && !revealed;
  const partners = acceptedPartners(review);
  const sharedFrom = review.together?.sharedText ? review.together.invitedBy : null;

  return (
    <article className={`group flex items-start gap-5 sm:gap-6 ${className}`}>
      {!hideMovie && (
        <Link href={filmHref(movie)} className="w-16 sm:w-[72px] shrink-0">
          <Poster title={movie.title} posterPath={movie.posterPath} size="w185" sizes="72px" />
        </Link>
      )}

      <div className="flex flex-col min-w-0 flex-1">
        {!hideMovie && (
          <h3 className="font-serif text-xl sm:text-2xl font-semibold leading-tight">
            <Link href={filmHref(movie)} className="hover:text-brand-orange transition-colors">
              {movie.title}
            </Link>{" "}
            {movie.releaseYear && (
              <span className="font-sans text-base font-normal text-brand-slate">{movie.releaseYear}</span>
            )}
          </h3>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-2 text-sm text-brand-slate">
          {!hideUser && (
            <Link
              href={`/u/${user.username}`}
              className="flex items-center gap-2 font-semibold text-foreground/90 hover:text-brand-orange transition-colors"
            >
              <Avatar name={user.name} username={user.username} avatar={user.avatar} size="sm" />
              {user.name}
            </Link>
          )}
          {partners.length > 0 && <TogetherWith partners={partners} />}
          {review.rating !== null && <StarRating rating={toRating(review.rating)} size={16} />}
          {review.liked && (
            <HeartIcon size={15} weight="fill" className="text-brand-orange" aria-label="Curtiu" />
          )}
          {review.rewatch && (
            <span className="flex items-center gap-1 text-xs font-medium text-brand-emerald" title="Reassistido">
              <ArrowsClockwiseIcon size={14} weight="bold" />
              reassistido
            </span>
          )}
          <span title={`Registrado ${timeAgo(review.createdAt)}`}>
            Assistido em {shortDate(review.watchedOn)}
          </span>
        </div>

        {review.text && hideText && (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="group/spoiler mt-3 flex items-center gap-3 w-full max-w-2xl px-4 py-3 rounded-xl border border-dashed border-brand-crimson/30 bg-brand-crimson/5 text-left text-sm text-brand-slate hover:border-brand-crimson/60 transition-colors"
          >
            <WarningIcon size={20} className="shrink-0 text-brand-crimson" />
            <span className="flex-1">Esta review contém spoilers.</span>
            <span className="flex items-center gap-1.5 font-medium text-brand-crimson group-hover/spoiler:underline">
              <EyeIcon size={16} />
              Mostrar mesmo assim
            </span>
          </button>
        )}

        {review.text && !hideText && (
          <>
            {review.spoiler && (
              <span className="mt-3 flex items-center gap-1.5 w-fit text-[11px] font-bold uppercase tracking-[0.15em] text-brand-crimson">
                <WarningIcon size={13} weight="bold" />
                Spoiler
              </span>
            )}
            {sharedFrom && (
              <span className="mt-3 block text-xs text-brand-slate">Review escrita por {sharedFrom.name}</span>
            )}
            <ReviewText
              text={review.text}
              inline={excerpt}
              className={`${review.spoiler || sharedFrom ? "mt-1.5" : "mt-3"} font-serif text-[17px] leading-[1.7] text-foreground/85 max-w-2xl ${excerpt ? "line-clamp-4" : ""}`}
            />
          </>
        )}

        {excerpt && review.text && (hideText || review.text.length > EXCERPT_LENGTH) && (
          <Link
            href={reviewHref(review)}
            className="mt-2 w-fit font-serif text-[15px] font-semibold text-foreground hover:text-brand-orange"
          >
            ver review completa
          </Link>
        )}

        {/* só registro com nota não tem review para curtir */}
        {likeable && review.text && <CardLike review={review} isOwn={isOwn} />}
      </div>
    </article>
  );
}

/** curtir a review direto da lista; cada card busca as próprias curtidas */
function CardLike({ review, isOwn }: { review: MovieReview; isOwn: boolean }) {
  const { status } = useAuth();
  const engagement = useFetch(status === "loading" ? null : review.id, getReviewEngagement);
  return (
    <div className="mt-3 empty:hidden">
      <ReviewLikeButton
        reviewId={review.id}
        href={reviewHref(review)}
        isOwn={isOwn}
        engagement={engagement.data}
        onChange={engagement.setData}
        like={likeReview}
        unlike={unlikeReview}
        compact
      />
    </div>
  );
}
