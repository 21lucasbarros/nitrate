"use client";

import { useState } from "react";
import Link from "next/link";
import { HeartIcon } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import type { ReviewEngagement } from "@/lib/types/review";

/** curtir a review (não o filme ou a série). Quem escreveu só vê quantas curtidas recebeu. */
export function ReviewLikeButton({ reviewId, href, isOwn, engagement, onChange, like, unlike, compact = false }: {
  reviewId: number;
  /** endereço da página, para voltar depois do login */
  href: string;
  isOwn: boolean;
  engagement: ReviewEngagement | undefined;
  onChange: (engagement: ReviewEngagement) => void;
  like: (reviewId: number) => Promise<ReviewEngagement>;
  unlike: (reviewId: number) => Promise<ReviewEngagement>;
  /** nas listas de reviews: "Curtir review · 18 curtidas", menor, sem "0 curtidas" */
  compact?: boolean;
}) {
  const { status } = useAuth();
  const [busy, setBusy] = useState(false);
  const count = engagement?.likesCount ?? 0;
  const liked = engagement?.likedByMe ?? false;
  const countLabel = `${count} ${count === 1 ? "curtida" : "curtidas"}`;
  const label = compact ? (
    <>
      <span className="font-semibold">{liked ? "Curtiu" : "Curtir review"}</span>
      {count > 0 && <span className="text-brand-slate">{countLabel}</span>}
    </>
  ) : (
    countLabel
  );
  const iconSize = compact ? 16 : 20;

  if (compact && isOwn) {
    if (count === 0) return null;
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-brand-slate">
        <HeartIcon size={iconSize} weight="fill" className="text-brand-orange" />
        <span className="tabular-nums">{countLabel}</span>
      </span>
    );
  }

  // na lista, enquanto o número não chega, o botão já aparece no lugar (sem pular a página)
  if (compact && !engagement && !isOwn) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-brand-slate/60">
        <HeartIcon size={iconSize} />
        <span className="font-semibold">Curtir review</span>
      </span>
    );
  }

  if (isOwn || !engagement) {
    return (
      <span className="inline-flex items-center gap-2 text-sm text-brand-slate">
        <HeartIcon size={20} weight={count > 0 ? "fill" : "regular"} className={count > 0 ? "text-brand-orange" : ""} />
        <span className="tabular-nums">{engagement ? label : "–"}</span>
      </span>
    );
  }

  if (status !== "authenticated") {
    return (
      <Link
        href={`/sign-in?redirect=${encodeURIComponent(href)}`}
        className={`inline-flex items-center ${compact ? "gap-1.5" : "gap-2"} text-sm text-brand-slate hover:text-brand-orange transition-colors`}
      >
        <HeartIcon size={iconSize} />
        <span className="tabular-nums flex items-center gap-1.5">{label}</span>
      </Link>
    );
  }

  const toggle = async () => {
    setBusy(true);
    // otimista: o coração responde na hora; a resposta do servidor confirma o número
    onChange({ ...engagement, likedByMe: !liked, likesCount: count + (liked ? -1 : 1) });
    try {
      onChange(liked ? await unlike(reviewId) : await like(reviewId));
    } catch {
      onChange(engagement);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={liked}
      className={`group inline-flex items-center ${compact ? "gap-1.5" : "gap-2"} text-sm transition-colors ${
        liked ? "text-brand-orange" : compact ? "text-foreground/80 hover:text-brand-orange" : "text-brand-slate hover:text-brand-orange"
      }`}
    >
      <HeartIcon
        size={iconSize}
        weight={liked ? "fill" : "regular"}
        className={`transition-transform ${liked ? "scale-110" : "group-hover:scale-110"}`}
      />
      <span className="tabular-nums flex items-center gap-1.5">{label}</span>
      <span className="sr-only">{liked ? "Descurtir a review" : "Curtir a review"}</span>
    </button>
  );
}
