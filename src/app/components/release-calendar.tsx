"use client";

import Link from "next/link";
import type { Movie } from "@/types/movie";
import type { WatchlistItem } from "@/lib/types/review";
import { monthLabel, todayIso } from "@/utils/format";
import { filmHref } from "@/utils/movie-link";
import { isMovieUpcoming, parseIsoDate } from "@/utils/release";
import { Poster } from "./ui/poster";

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Ainda não estreou: delega para a classificação compartilhada (a data que vem na watchlist já é a do Brasil).
 */
export function isUpcoming(movie: Movie, today = todayIso()): boolean {
  return isMovieUpcoming(movie, today);
}

/** "hoje", "amanhã", "em 12 dias" a partir de "2027-01-21" */
function countdown(isoDate: string, today: string): string {
  const days = Math.round((parseDate(isoDate).getTime() - parseDate(today).getTime()) / DAY_MS);
  if (days <= 0) return "hoje";
  if (days === 1) return "amanhã";
  return `em ${days} dias`;
}

function parseDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Calendário de estreias: os filmes da watchlist que ainda não estrearam, agrupados por mês,
 * com a data de estreia no Brasil. Os sem data marcada ficam no fim.
 */
export function ReleaseCalendar({ items }: { items: WatchlistItem[] }) {
  const today = todayIso();
  const dated = items
    .filter((item) => parseIsoDate(item.movie.releaseDate) !== null)
    .sort((a, b) => a.movie.releaseDate!.localeCompare(b.movie.releaseDate!));
  const undated = items.filter((item) => parseIsoDate(item.movie.releaseDate) === null);

  const months = new Map<string, WatchlistItem[]>();
  for (const item of dated) {
    const key = item.movie.releaseDate!.slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), item]);
  }

  return (
    <div className="space-y-10">
      {[...months].map(([month, monthItems]) => (
        <section key={month}>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-orange">{monthLabel(month)}</h2>
          <ul className="divide-y divide-foreground/5">
            {monthItems.map((item) => (
              <ReleaseRow key={item.movie.id} movie={item.movie} today={today} />
            ))}
          </ul>
        </section>
      ))}
      {undated.length > 0 && (
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-slate">Sem data marcada</h2>
          <ul className="divide-y divide-foreground/5">
            {undated.map((item) => (
              <ReleaseRow key={item.movie.id} movie={item.movie} today={today} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ReleaseRow({ movie, today }: { movie: Movie; today: string }) {
  const date = movie.releaseDate ? parseDate(movie.releaseDate) : null;
  return (
    <li>
      <Link href={filmHref(movie)} className="group flex items-center gap-4 py-3 -mx-2 px-2 rounded-md hover:bg-surface/60 transition-colors">
        {/* a folhinha do calendário: dia do mês e dia da semana */}
        <div className="w-12 shrink-0 text-center">
          {date ? (
            <>
              <span className="block text-2xl font-medium leading-none tabular-nums">{date.getDate()}</span>
              <span className="mt-1 block text-[11px] uppercase tracking-wider text-brand-slate">{WEEKDAYS[date.getDay()]}</span>
            </>
          ) : (
            <span className="block text-xl leading-none text-brand-slate/60">?</span>
          )}
        </div>
        <Poster title={movie.title} posterPath={movie.posterPath} size="w185" sizes="40px" className="w-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium group-hover:text-brand-orange transition-colors">{movie.title}</p>
          {movie.director && <p className="truncate text-sm text-brand-slate">de {movie.director}</p>}
        </div>
        {movie.releaseDate && (
          <span className="shrink-0 text-sm tabular-nums text-brand-slate">{countdown(movie.releaseDate, today)}</span>
        )}
      </Link>
    </li>
  );
}
