"use client";

import Image from "next/image";
import Link from "next/link";
import { HeartIcon } from "@phosphor-icons/react";

import { Poster } from "@/app/components/ui/poster";
import { StarRating } from "@/app/components/ui/star-rating";
import type { RankedItem, RetrospectiveFilm } from "@/lib/types/retrospective";
import { posterUrl } from "@/utils/poster";
import { toRating } from "@/utils/rating";
import { filmHref } from "@/utils/movie-link";

// Seções em comum da retrospectiva mensal e da anual

export function Centered({ children }: { children: React.ReactNode }) {
  return <main className="pt-48 pb-24 px-6 flex flex-col items-center text-center">{children}</main>;
}

export function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-8">
      <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">{eyebrow}</span>
      <h2 className="text-2xl sm:text-3xl font-medium tracking-tight mt-2">{title}</h2>
    </div>
  );
}

/** fundo da capa: pôsteres do período (filmes e séries), apagados, em grade */
export function PosterMosaic({ posterPaths }: { posterPaths: (string | null)[] }) {
  const posters = posterPaths.map((path) => posterUrl(path, "w185")).filter((src): src is string => !!src);
  if (posters.length === 0) return null;
  // repete os pôsteres para preencher a grade mesmo em meses com poucos filmes
  const tiles = Array.from({ length: 24 }, (_, i) => posters[i % posters.length]);
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <div className="grid grid-cols-6 sm:grid-cols-8 gap-1 -rotate-6 scale-125 opacity-25 grayscale">
        {tiles.map((src, i) => (
          <div key={i} className="relative aspect-2/3">
            <Image src={src} alt="" fill sizes="120px" className="object-cover" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-linear-to-t from-brand-charcoal via-brand-charcoal/85 to-brand-charcoal/60" />
    </div>
  );
}

/** pódio: o favorito maior, os outros ao lado */
export function Favorites({ films, eyebrow = "Pelas suas notas", title = "Suas obras favoritas", restClassName = "sm:grid-cols-4" }: {
  films: RetrospectiveFilm[];
  eyebrow?: string;
  title?: string;
  restClassName?: string;
}) {
  const [first, ...rest] = films;
  return (
    <section className="pt-20">
      <SectionTitle eyebrow={eyebrow} title={title} />
      <div className="flex flex-col md:flex-row gap-8 md:gap-10">
        <FavoriteCard film={first} rank={1} large />
        {rest.length > 0 && (
          <ol className={`grid grid-cols-2 ${restClassName} gap-5 flex-1 content-start`}>
            {rest.map((film, i) => (
              <li key={film.movie.id}>
                <FavoriteCard film={film} rank={i + 2} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function FavoriteCard({ film, rank, large = false }: { film: RetrospectiveFilm; rank: number; large?: boolean }) {
  return (
    <Link href={filmHref(film.movie)} className={`group block ${large ? "w-56 sm:w-64 shrink-0" : ""}`}>
      <div className="relative">
        <Poster
          title={film.movie.title}
          posterPath={film.movie.posterPath}
          size={large ? "w500" : "w342"}
          sizes={large ? "256px" : "180px"}
          className="group-hover:ring-brand-orange/50 transition-all"
        />
        <span
          className={`absolute -top-3 -left-3 flex items-center justify-center rounded-full bg-brand-orange text-white font-semibold shadow-lg ${large ? "w-12 h-12 text-xl" : "w-8 h-8 text-sm"}`}
        >
          {rank}
        </span>
      </div>
      <p className={`mt-3 font-medium leading-tight group-hover:text-brand-blue transition-colors ${large ? "text-lg" : "text-sm"}`}>
        {film.movie.title}
      </p>
      <div className="flex items-center gap-1.5 mt-1.5">
        {film.rating !== null && <StarRating rating={toRating(film.rating)} size={large ? 16 : 12} />}
        {film.liked && <HeartIcon size={large ? 15 : 12} weight="fill" className="text-brand-orange" />}
      </div>
    </Link>
  );
}

/** ranking com barras proporcionais; com `total`, mostra também a porcentagem */
export function RankedBars({ eyebrow, title, items, unit, total }: {
  eyebrow: string;
  title: string;
  items: RankedItem[];
  unit: string;
  total?: number;
}) {
  const max = Math.max(...items.map((i) => i.count));
  return (
    <section>
      <SectionTitle eyebrow={eyebrow} title={title} />
      <ol className="flex flex-col gap-5">
        {items.map((item, i) => (
          <li key={item.name}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="flex items-baseline gap-3 min-w-0">
                <span className="font-mono text-xs text-brand-slate/40 w-5">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-medium truncate">{item.name}</span>
              </span>
              <span className="text-sm text-brand-slate/60 shrink-0">
                {total ? `${Math.round((item.count / total) * 100)}%` : `${item.count} ${unit}${item.count > 1 ? "s" : ""}`}
              </span>
            </div>
            <div className="mt-2 ml-8 h-1.5 rounded-full bg-foreground/5 overflow-hidden">
              <div
                className={`h-full rounded-full ${i === 0 ? "bg-brand-orange" : "bg-brand-slate/40"}`}
                style={{ width: `${(item.count / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Actors({ items }: { items: RankedItem[] }) {
  return (
    <section className="pt-20">
      <SectionTitle eyebrow="Rostos de sempre" title="Atores recorrentes" />
      <ul className="flex flex-wrap gap-3">
        {items.map((actor) => (
          <li
            key={actor.name}
            className="flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-surface"
          >
            <span className="font-medium">{actor.name}</span>
            <span className="px-2.5 py-1 rounded-full bg-brand-orange/10 text-brand-orange text-xs font-semibold">
              {actor.count} filmes
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const RATING_STEPS = ["0.5", "1.0", "1.5", "2.0", "2.5", "3.0", "3.5", "4.0", "4.5", "5.0"];

export function RatingChart({ distribution }: { distribution: Record<string, number> }) {
  const max = Math.max(1, ...RATING_STEPS.map((k) => distribution[k] ?? 0));
  return (
    <section className="pt-20">
      <SectionTitle eyebrow="Como você avaliou" title="Distribuição das notas" />
      <div className="flex items-end gap-2 sm:gap-3 h-44">
        {RATING_STEPS.map((step) => {
          const count = distribution[step] ?? 0;
          return (
            <div key={step} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
              {count > 0 && <span className="text-xs font-mono text-brand-slate/60">{count}</span>}
              <div
                className={`w-full rounded-t-md ${count > 0 ? "bg-brand-orange" : "bg-foreground/5"}`}
                style={{ height: count > 0 ? `${(count / max) * 100}%` : "4px" }}
              />
              <span className="text-[11px] font-mono text-brand-slate/50">
                {Number(step).toLocaleString("pt-BR")}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
