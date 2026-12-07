"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRightIcon, CircleNotchIcon, QuestionIcon, StarIcon } from "@phosphor-icons/react";

import Header from "@/app/components/header";
import { MovieGrid, type MovieGridItem } from "@/app/components/movie-grid";
import { PersonPhoto } from "@/app/components/ui/person-photo";
import { Poster } from "@/app/components/ui/poster";
import { RELIC_TONES, RelicEmblem } from "@/app/components/ui/relic-emblem";
import { SectionHeading } from "@/app/components/ui/section-heading";
import { formatScore } from "@/app/components/ui/rating-meter";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getFranchise, getFranchiseProgress } from "@/lib/services/franchise-service";
import type { Franchise, FranchiseEra, FranchiseFilm, FranchiseProgress } from "@/types/franchise";
import { todayIso } from "@/utils/format";
import { movieHref } from "@/utils/movie-link";
import { seriesHref } from "@/utils/series-link";
import { backdropUrl } from "@/utils/poster";
import { personHref } from "@/utils/person-link";
import { eraRelic, franchiseRelic, secretRelic } from "@/utils/relics";

export default function FranchisePage() {
  const params = useParams<{ slug: string }>();
  const ref = /^[a-z0-9-]{1,120}$/.test(params.slug) ? params.slug : null;
  const franchise = useFetch(ref, getFranchise);
  const { status, user } = useAuth();
  // quanto da franquia eu já vi: só com sessão
  const progress = useFetch(status === "authenticated" && franchise.data ? franchise.data.slug : null, getFranchiseProgress);

  const notFound = ref === null || (franchise.error instanceof ApiError && franchise.error.status === 404);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      {notFound ? (
        <div className="pt-48 pb-24 text-center">
          <h1 className="text-3xl font-medium tracking-tight">Franquia não encontrada.</h1>
          <Link href="/movies" className="inline-block mt-6 text-brand-blue hover:underline">Voltar para os filmes</Link>
        </div>
      ) : !franchise.data ? (
        <div className="pt-48 pb-24 flex justify-center text-brand-slate/40">
          {franchise.error ? "Não foi possível carregar esta franquia." : <CircleNotchIcon size={32} className="animate-spin" />}
        </div>
      ) : (
        <FranchiseView
          franchise={franchise.data}
          progress={progress.data ?? null}
          signedOut={status === "anonymous"}
          username={user?.username ?? null}
        />
      )}
    </div>
  );
}

const isUpcoming = (film: FranchiseFilm, today: string) => !film.releaseDate || film.releaseDate > today;

function FranchiseView({ franchise, progress, signedOut, username }: {
  franchise: Franchise;
  progress: FranchiseProgress | null;
  signedOut: boolean;
  username: string | null;
}) {
  const today = todayIso();
  const { films } = franchise;
  const seen = useMemo(() => new Set(progress?.watchedTmdbIds ?? []), [progress]);
  const seenSeries = useMemo(() => new Set(progress?.watchedSeriesTmdbIds ?? []), [progress]);
  const series = franchise.series ?? [];
  const eras = franchise.eras ?? [];
  // os da série oficial: só eles são numerados e contam no progresso
  const official = films.filter((f) => !f.unofficial);
  const released = official.filter((f) => !isUpcoming(f, today));
  // o primeiro já lançado que você ainda não viu
  const next = progress ? released.find((f) => !seen.has(f.tmdbId)) : undefined;

  const years = films.map((f) => f.releaseYear).filter((y): y is number => y !== null);
  const span = years.length === 0 ? null : years[0] === years.at(-1) ? `${years[0]}` : `${years[0]}–${years.at(-1)}`;
  const backdrop = backdropUrl(franchise.backdropPath);
  const actors = eras.filter((e) => e.actorName).length;

  const filmItem = (film: FranchiseFilm) => ({
    movie: { id: film.id ?? `tmdb-${film.tmdbId}`, slug: film.slug, title: film.title, posterPath: film.posterPath, releaseYear: film.releaseYear },
    href: movieHref(film),
    watched: seen.has(film.tmdbId),
    badge: isUpcoming(film, today) ? (
      <span className="text-brand-orange">Em breve</span>
    ) : film.tmdbId === next?.tmdbId ? (
      <span className="text-brand-emerald">Próximo</span>
    ) : null,
    subtitle: film.unofficial ? (
      <span className="text-brand-slate/70">Fora da série oficial</span>
    ) : (
      <span className="inline-flex items-center gap-2">
        <span>Filme {official.indexOf(film) + 1}</span>
        {film.nitrateRating !== null && (
          <span className="inline-flex items-center gap-0.5 text-foreground/70" title={`${film.nitrateRatings} ${film.nitrateRatings === 1 ? "nota" : "notas"} no Nitrate`}>
            <StarIcon size={10} weight="fill" className="text-brand-orange" />
            {formatScore(Math.round(film.nitrateRating * 10) / 10)}
          </span>
        )}
      </span>
    ),
  });

  return (
    <>
      <div className="relative h-[340px] lg:h-[420px] -mb-[220px] lg:-mb-[260px]">
        {backdrop && <Image src={backdrop} alt="" fill priority sizes="100vw" className="object-cover object-[center_30%] opacity-30" />}
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/70 to-background/20" />
      </div>

      <main className="relative pb-24 px-6 md:px-12 xl:px-24 max-w-[1400px] mx-auto">
        <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">Franquia</span>
        <div className="mt-2 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
          <div className="min-w-0">
            <h1 className="font-serif text-5xl sm:text-6xl font-semibold tracking-tight leading-none text-balance">{franchise.name}</h1>
            <p className="mt-3 text-sm text-brand-slate">
              {films.length} {films.length === 1 ? "filme" : "filmes"}
              {actors > 1 ? <> · {actors} atores no papel</> : span && <> · {span}</>}
            </p>
            {franchise.overview && (
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-foreground/70 line-clamp-3">{franchise.overview}</p>
            )}
          </div>

          <div className="w-full md:w-80 shrink-0">
            {progress && progress.total > 0 ? (
              <ProgressPanel franchise={franchise} progress={progress} seen={seen} next={next} today={today} username={username} />
            ) : signedOut ? (
              <p className="text-sm text-brand-slate">
                <Link href={`/sign-in?redirect=${encodeURIComponent(`/franquia/${franchise.slug}`)}`} className="font-semibold text-foreground hover:text-brand-orange">
                  Entre
                </Link>{" "}
                para acompanhar quanto você já viu.
              </p>
            ) : null}
          </div>
        </div>

        {eras.length > 0 ? (
          <EraSections
            franchise={franchise}
            eras={eras}
            seen={seen}
            today={today}
            progress={progress}
            filmItem={filmItem}
          />
        ) : (
          <div className="mt-12">
            <MovieGrid showTitles variant="five" items={films.map(filmItem)} />
          </div>
        )}

        {/* as séries não contam no progresso: ficam à parte, depois dos filmes */}
        {series.length > 0 && (
          <section className="mt-16">
            <SectionHeading title="Séries" count={series.length} />
            <MovieGrid
              showTitles
              variant="five"
              items={series.map((show) => ({
                movie: { id: show.id ?? `tmdb-tv-${show.tmdbId}`, title: show.name, posterPath: show.posterPath, releaseYear: show.firstAirYear },
                href: seriesHref(show),
                watched: seenSeries.has(show.tmdbId),
                subtitle: show.nitrateRating !== null && (
                  <span className="inline-flex items-center gap-0.5 text-foreground/70" title={`${show.nitrateRatings} ${show.nitrateRatings === 1 ? "nota" : "notas"} no Nitrate`}>
                    <StarIcon size={10} weight="fill" className="text-brand-orange" />
                    {formatScore(Math.round(show.nitrateRating * 10) / 10)}
                  </span>
                ),
              }))}
            />
          </section>
        )}
      </main>
    </>
  );
}

/** uma fatia por filme: verde se você viu, cinza se falta, tracejada se ainda não estreou */
function ProgressPanel({ franchise, progress, seen, next, today, username }: {
  franchise: Franchise;
  progress: FranchiseProgress;
  seen: Set<number>;
  next: FranchiseFilm | undefined;
  today: string;
  username: string | null;
}) {
  const { watched, total, achievement, secretAchievement } = progress;
  const complete = watched >= total;
  const relic = franchiseRelic(franchise);
  const tone = RELIC_TONES[relic.tone];
  // a secreta só aparece depois de conquistada
  const secret = secretAchievement ? secretRelic(franchise.tmdbCollectionId) : null;

  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-foreground/90">{complete ? `Você viu todos os ${total}` : `Você viu ${watched} de ${total}`}</span>
        <span className="text-brand-slate tabular-nums">{Math.floor((watched / total) * 100)}%</span>
      </div>
      <div className="mt-2.5 flex gap-1">
        {franchise.films.filter((f) => !f.unofficial).map((film) => (
          <span
            key={film.tmdbId}
            title={film.title}
            className={`h-1.5 flex-1 rounded-full ${seen.has(film.tmdbId) ? "bg-brand-emerald" : isUpcoming(film, today) ? "border border-dashed border-foreground/25" : "bg-foreground/15"}`}
          />
        ))}
      </div>

      {achievement ? (
        <Link
          href={username ? `/u/${username}?tab=conquistas` : "#"}
          className={`group mt-4 flex items-center gap-3 rounded-lg bg-linear-to-br via-surface to-surface px-3.5 py-3 ring-1 transition-colors hover:ring-foreground/25 ${tone.glow} ${tone.ring}`}
        >
          <RelicEmblem relic={relic} size="sm" />
          <span className="min-w-0">
            <span className={`block text-[10px] font-bold uppercase tracking-[0.18em] ${tone.text}`}>Relíquia conquistada</span>
            <span className="block mt-0.5 font-serif font-semibold leading-tight truncate">{relic.name}</span>
          </span>
        </Link>
      ) : !complete && next ? (
        <div className="mt-4 flex items-center gap-3 px-0.5" title={relic.description}>
          <RelicEmblem relic={relic} size="sm" locked />
          <span className="min-w-0 text-sm">
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-brand-slate">Veja todos para ganhar</span>
            <span className="block mt-0.5 font-serif font-semibold leading-tight text-foreground/70 truncate">{relic.name}</span>
          </span>
        </div>
      ) : null}

      {secret && secretAchievement && (
        <Link
          href={username ? `/u/${username}?tab=conquistas` : "#"}
          className="mt-2 flex items-center gap-3 rounded-lg border border-dashed border-foreground/20 px-3.5 py-2.5 transition-colors hover:border-foreground/40"
          title={secret.criterion}
        >
          <RelicEmblem relic={secret} size="sm" secret />
          <span className="min-w-0">
            <span className={`block text-[10px] font-bold uppercase tracking-[0.18em] ${RELIC_TONES[secret.tone].text}`}>Relíquia secreta</span>
            <span className="block mt-0.5 font-serif font-semibold leading-tight truncate">{secret.name}</span>
          </span>
        </Link>
      )}

      {!achievement && next && (
        <Link
          href={movieHref(next)}
          className="group mt-3 flex items-center gap-3 rounded-lg bg-surface ring-1 ring-foreground/[0.06] p-2 pr-3.5 hover:ring-foreground/15 transition-colors"
        >
          <div className="w-9 shrink-0">
            <Poster title={next.title} posterPath={next.posterPath} size="w185" sizes="36px" />
          </div>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] uppercase tracking-[0.14em] text-brand-emerald/80">Próximo para você</span>
            <span className="block mt-0.5 text-sm font-medium truncate group-hover:text-brand-orange transition-colors">{next.title}</span>
          </span>
          <ArrowRightIcon size={15} className="shrink-0 text-brand-slate group-hover:translate-x-0.5 group-hover:text-foreground transition-all" />
        </Link>
      )}
    </div>
  );
}

type FilmItem = (film: FranchiseFilm) => MovieGridItem;

/** a franquia dividida pelo ator do protagonista (007): atalhos por era e um bloco para cada uma */
function EraSections({ franchise, eras, seen, today, progress, filmItem }: {
  franchise: Franchise;
  eras: FranchiseEra[];
  seen: Set<number>;
  today: string;
  progress: FranchiseProgress | null;
  filmItem: FilmItem;
}) {
  const [active, setActive] = useState<number | null>(null);
  const byId = new Map(franchise.films.map((f) => [f.tmdbId, f]));
  const shown = active === null ? eras : eras.filter((e) => e.actorTmdbId === active);

  return (
    <>
      <div className="mt-12 flex gap-2 overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0 [scrollbar-width:none]">
        <EraChip label="Todas as eras" active={active === null} onClick={() => setActive(null)} />
        {eras.filter((e) => e.actorTmdbId !== null).map((era) => (
          <EraChip
            key={era.actorTmdbId}
            label={era.actorName!.split(" ").at(-1)!}
            photo={<PersonPhoto name={era.actorName!} profilePath={era.profilePath} sizes="24px" className="w-6" />}
            active={active === era.actorTmdbId}
            onClick={() => setActive(era.actorTmdbId)}
          />
        ))}
      </div>

      <div className="mt-10 flex flex-col gap-16">
        {shown.map((era) => {
          const films = era.films.map((id) => byId.get(id)).filter((f): f is FranchiseFilm => f !== undefined);
          return (
            <EraSection
              key={era.actorTmdbId ?? "sem-ator"}
              franchise={franchise}
              era={era}
              films={films}
              seen={seen}
              today={today}
              progress={progress}
              filmItem={filmItem}
            />
          );
        })}
      </div>
    </>
  );
}

function EraSection({ franchise, era, films, seen, today, progress, filmItem }: {
  franchise: Franchise;
  era: FranchiseEra;
  films: FranchiseFilm[];
  seen: Set<number>;
  today: string;
  progress: FranchiseProgress | null;
  filmItem: FilmItem;
}) {
  // na conta da era, só os já lançados da série oficial
  const counted = films.filter((f) => !f.unofficial && !isUpcoming(f, today));
  const watched = counted.filter((f) => seen.has(f.tmdbId)).length;
  const years = films.map((f) => f.releaseYear).filter((y): y is number => y !== null);
  const achievement = progress?.eraAchievements?.find((a) => a.person.tmdbId === era.actorTmdbId);
  const relic = era.actorName
    ? eraRelic({ franchiseTmdbId: franchise.tmdbCollectionId, actorName: era.actorName, character: era.character })
    : null;

  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 mb-6 border-b border-foreground/10">
        <div className="flex items-center gap-4 min-w-0">
          {era.actorName ? (
            <Link href={personHref({ tmdbId: era.actorTmdbId!, slug: era.actorSlug })} className="group shrink-0">
              <PersonPhoto name={era.actorName} profilePath={era.profilePath} sizes="56px" className="w-14 group-hover:ring-2 group-hover:ring-brand-orange transition-shadow" />
            </Link>
          ) : (
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-foreground/5 ring-1 ring-foreground/10 text-brand-slate">
              <QuestionIcon size={22} />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.16em] text-brand-slate/70">
              {era.actorName ? "Era" : films.every((f) => isUpcoming(f, today)) ? "Ainda sem ator anunciado" : "Fora das eras"}
            </p>
            <h2 className="font-serif text-2xl font-semibold leading-tight">
              {era.actorName ? (
                <Link href={personHref({ tmdbId: era.actorTmdbId!, slug: era.actorSlug })} className="hover:text-brand-orange transition-colors">
                  {era.actorName}
                </Link>
              ) : films.every((f) => isUpcoming(f, today)) ? (
                "Próximos filmes"
              ) : (
                "Outros filmes"
              )}
            </h2>
            <p className="mt-0.5 text-sm text-brand-slate">
              {/* uma era que ainda não estreou (o ator do próximo filme) não tem ano */}
              {years.length === 0 ? "Em breve" : years[0] === years.at(-1) ? years[0] : `${years[0]}–${years.at(-1)}`} ·{" "}
              {films.length} {films.length === 1 ? "filme" : "filmes"}
            </p>
          </div>
        </div>

        {relic && counted.length > 0 && progress && (
          achievement ? (
            <div className={`flex items-center gap-3 rounded-lg bg-linear-to-br via-surface to-surface px-3.5 py-2.5 ring-1 sm:max-w-xs ${RELIC_TONES[relic.tone].glow} ${RELIC_TONES[relic.tone].ring}`} title={relic.description}>
              <RelicEmblem relic={relic} size="sm" />
              <span className="min-w-0">
                <span className={`block text-[10px] font-bold uppercase tracking-[0.18em] ${RELIC_TONES[relic.tone].text}`}>Era completa</span>
                <span className="block mt-0.5 font-serif font-semibold leading-tight truncate">{relic.name}</span>
              </span>
            </div>
          ) : (
            <div className="sm:w-60">
              <div className="flex items-baseline justify-between text-[13px]">
                <span className="text-foreground/80">Você viu {watched} de {counted.length}</span>
                <span className="text-brand-slate tabular-nums">{Math.floor((watched / counted.length) * 100)}%</span>
              </div>
              <div className="mt-2 flex gap-1">
                {counted.map((film) => (
                  <span key={film.tmdbId} title={film.title} className={`h-1.5 flex-1 rounded-full ${seen.has(film.tmdbId) ? "bg-brand-emerald" : "bg-foreground/15"}`} />
                ))}
              </div>
              <p className="mt-2 flex items-center gap-2 text-xs text-brand-slate" title={relic.description}>
                <RelicEmblem relic={relic} size="xs" locked />
                <span className="truncate">{relic.name}</span>
              </p>
            </div>
          )
        )}
      </div>

      <MovieGrid showTitles variant="five" items={films.map(filmItem)} />
    </section>
  );
}

function EraChip({ label, photo, active, onClick }: { label: string; photo?: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 inline-flex items-center gap-2 h-9 rounded-full border text-[13px] transition-colors ${photo ? "pl-1.5 pr-3.5" : "px-3.5"} ${active ? "border-brand-orange/60 bg-brand-orange/10 text-foreground" : "border-foreground/15 text-brand-slate hover:text-foreground hover:border-foreground/30"}`}
    >
      {photo}
      {label}
    </button>
  );
}
