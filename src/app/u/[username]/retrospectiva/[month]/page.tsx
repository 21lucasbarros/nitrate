"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CaretLeftIcon,
  CaretRightIcon,
  CircleNotchIcon,
  HeartIcon,
  InstagramLogoIcon,
} from "@phosphor-icons/react";

import Header from "@/app/components/header";
import { Poster } from "@/app/components/ui/poster";
import { StarRating } from "@/app/components/ui/star-rating";
import { ApiError } from "@/lib/api-client";
import { YEAR_PATTERN } from "@/lib/annual-retrospective";
import { useFetch } from "@/lib/hooks/use-fetch";
import { shareStoryFile, useStoryImage } from "@/lib/hooks/use-story-image";
import { getMyRetrospective, getMyRetrospectiveMonths } from "@/lib/services/retrospective-service";
import { PrivateNotice, useOwnerAccess } from "../retrospective-access";
import {
  Actors,
  Centered,
  Favorites,
  PosterMosaic,
  RankedBars,
  RatingChart,
  SectionTitle,
} from "../retrospective-sections";
import { AnnualRetrospectivePage } from "./annual";
import type { Retrospective, RetrospectiveFilm, RetrospectiveSeries } from "@/lib/types/retrospective";
import { seasonLabel } from "@/types/series";
import { monthLabel } from "@/utils/format";
import { toRating } from "@/utils/rating";
import { filmHref } from "@/utils/movie-link";
import { seriesHref } from "@/utils/series-link";

const fetchMonths = () => getMyRetrospectiveMonths();

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** /u/{username}/retrospectiva/2026-10 é a do mês; /u/{username}/retrospectiva/2026, a do ano */
export default function RetrospectivePage() {
  const { month } = useParams<{ month: string }>();
  return YEAR_PATTERN.test(month) ? <AnnualRetrospectivePage /> : <MonthlyRetrospectivePage />;
}

function MonthlyRetrospectivePage() {
  const { username, month } = useParams<{ username: string; month: string }>();
  const validMonth = MONTH_PATTERN.test(month);
  const access = useOwnerAccess(username);

  // a retrospectiva é exclusiva do dono: só busca quando é a própria pessoa
  const retro = useFetch(access === "owner" && validMonth ? month : null, getMyRetrospective);
  const months = useFetch(access === "owner" ? "months" : null, fetchMonths);

  const notFound = !validMonth || (retro.error instanceof ApiError && retro.error.status === 404);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      {access === "other" ? (
        <PrivateNotice username={username} />
      ) : access !== "owner" ? (
        <Centered>
          <CircleNotchIcon size={32} className="animate-spin text-brand-slate/40" />
        </Centered>
      ) : notFound ? (
        <Centered>
          <h1 className="text-3xl font-medium tracking-tight">Retrospectiva não encontrada.</h1>
          <Link href={`/u/${username}`} className="mt-6 text-brand-blue hover:underline">Voltar ao perfil</Link>
        </Centered>
      ) : !retro.data ? (
        <Centered>
          {retro.error ? (
            <p className="text-brand-slate/60">Não foi possível carregar a retrospectiva.</p>
          ) : (
            <CircleNotchIcon size={32} className="animate-spin text-brand-slate/40" />
          )}
        </Centered>
      ) : (
        <Dossier retro={retro.data} months={months.data ?? []} />
      )}
    </div>
  );
}

function Dossier({ retro, months }: { retro: Retrospective; months: string[] }) {
  const [monthName, year] = monthLabel(retro.month).split(" de ");
  const firstName = retro.name.split(" ")[0];

  // meses vêm do mais recente para o mais antigo
  const index = months.indexOf(retro.month);
  const newer = index > 0 ? months[index - 1] : null;
  const older = index >= 0 && index < months.length - 1 ? months[index + 1] : null;

  return (
    <main>
      {/* capa */}
      <section className="relative overflow-hidden bg-brand-charcoal text-foreground pt-36 sm:pt-40 pb-16 sm:pb-20 px-6 md:px-12 xl:px-24">
        <PosterMosaic posterPaths={[...retro.films.map((f) => f.movie.posterPath), ...retro.series.map((s) => s.series.posterPath)]} />
        <div className="relative max-w-[1400px] mx-auto">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-bold tracking-[0.25em] uppercase text-brand-orange">
              Retrospectiva · Nitrate
            </span>
            <div className="flex items-center gap-3">
              <Link
                href={`/u/${retro.username}/retrospectiva/${year}`}
                className="px-4 py-2 rounded-full border border-background/20 text-sm font-medium hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                Ver {year}
              </Link>
              <MonthNav username={retro.username} newer={newer} older={older} />
            </div>
          </div>

          <h1 className="mt-6 text-6xl sm:text-8xl md:text-9xl font-semibold tracking-tighter leading-[0.85] capitalize">
            {monthName}
            <span className="block italic font-light text-foreground/50 text-4xl sm:text-6xl md:text-7xl mt-2 normal-case">
              de {year}
            </span>
          </h1>

          <div className="mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-8">
            <p className="text-lg sm:text-xl text-foreground/70 font-light max-w-md">
              O mês de{" "}
              <Link href={`/u/${retro.username}`} className="font-medium text-foreground hover:text-brand-orange transition-colors">
                {firstName}
              </Link>{" "}
              no cinema.
            </p>
            <div className="flex items-end gap-8 sm:gap-10">
              <div className="flex items-end gap-4">
                <span className="text-8xl sm:text-9xl font-semibold tracking-tighter leading-none text-brand-orange">
                  {retro.filmsCount}
                </span>
                <span className="pb-3 text-sm uppercase tracking-[0.2em] text-foreground/60 leading-tight">
                  {retro.filmsCount === 1 ? "filme" : "filmes"}
                  <br />
                  {retro.filmsCount === 1 ? "assistido" : "assistidos"}
                </span>
              </div>
              {retro.seriesCount > 0 && (
                <div className="flex items-end gap-3">
                  <span className="text-6xl sm:text-7xl font-semibold tracking-tighter leading-none">{retro.seriesCount}</span>
                  <span className="pb-2 text-sm uppercase tracking-[0.2em] text-foreground/60 leading-tight">
                    {retro.seriesCount === 1 ? "série" : "séries"}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-6 md:px-12 xl:px-24 pb-24">
        {retro.filmsCount === 0 && retro.series.length === 0 ? (
          <div className="py-24 text-center text-brand-slate/60">
            <p className="text-lg">Nenhum filme ou série registrado em {monthLabel(retro.month)}.</p>
            <Link href="/movies" className="inline-block mt-4 font-medium text-brand-blue hover:underline">
              Explorar filmes
            </Link>
          </div>
        ) : retro.filmsCount === 0 ? (
          <SeriesOfTheMonth entries={retro.series} />
        ) : (
          <>
            <StatsStrip retro={retro} />
            {retro.favorites.length > 0 && <Favorites films={retro.favorites} />}

            <div className="grid lg:grid-cols-2 gap-x-16 gap-y-20 pt-20">
              {retro.topDirectors.length > 0 && (
                <RankedBars eyebrow="Atrás das câmeras" title="Diretores em destaque" items={retro.topDirectors} unit="filme" />
              )}
              {retro.topGenres.length > 0 && (
                <RankedBars
                  eyebrow="Seu humor do mês"
                  title="Gêneros mais frequentes"
                  items={retro.topGenres}
                  unit="filme"
                  total={retro.filmsCount}
                />
              )}
            </div>

            {retro.topActors.length > 0 && <Actors items={retro.topActors} />}
            {retro.averageRating !== null && <RatingChart distribution={retro.ratingDistribution} />}
            <MonthWall films={retro.films} />
            {retro.series.length > 0 && <SeriesOfTheMonth entries={retro.series} />}
          </>
        )}

        <ShareFooter retro={retro} />
      </div>
    </main>
  );
}

function MonthNav({ username, newer, older }: { username: string; newer: string | null; older: string | null }) {
  const base = "p-2 rounded-full border border-background/20 transition-colors";
  return (
    <nav aria-label="Outros meses" className="flex gap-2">
      {older ? (
        <Link href={`/u/${username}/retrospectiva/${older}`} className={`${base} hover:border-brand-orange hover:text-brand-orange`} aria-label={`Retrospectiva de ${monthLabel(older)}`}>
          <CaretLeftIcon size={18} />
        </Link>
      ) : (
        <span className={`${base} opacity-30`} aria-hidden="true"><CaretLeftIcon size={18} /></span>
      )}
      {newer ? (
        <Link href={`/u/${username}/retrospectiva/${newer}`} className={`${base} hover:border-brand-orange hover:text-brand-orange`} aria-label={`Retrospectiva de ${monthLabel(newer)}`}>
          <CaretRightIcon size={18} />
        </Link>
      ) : (
        <span className={`${base} opacity-30`} aria-hidden="true"><CaretRightIcon size={18} /></span>
      )}
    </nav>
  );
}

function StatsStrip({ retro }: { retro: Retrospective }) {
  const stats: [string, React.ReactNode][] = [
    ["Filmes", retro.filmsCount],
    ["Reviews escritas", retro.reviewsCount],
    ["Curtidos", retro.likesCount],
    ["Nota média", retro.averageRating !== null ? retro.averageRating.toLocaleString("pt-BR") : "—"],
  ];
  return (
    <dl className="grid grid-cols-2 md:grid-cols-4 border-b border-foreground/10">
      {stats.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse py-10 md:px-6 md:first:pl-0 md:border-l md:first:border-l-0 border-foreground/10">
          <dt className="text-xs uppercase tracking-[0.15em] text-brand-slate/60 mt-2">{label}</dt>
          <dd className="text-4xl sm:text-5xl font-semibold tracking-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function MonthWall({ films }: { films: RetrospectiveFilm[] }) {
  return (
    <section className="pt-20">
      <SectionTitle eyebrow="Diário" title="O mês inteiro" />
      <ol className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-4">
        {films.map((film) => (
          <li key={`${film.movie.id}-${film.watchedOn}`}>
            <Link href={filmHref(film.movie)} className="group block" title={film.movie.title}>
              <div className="relative">
                <Poster
                  title={film.movie.title}
                  posterPath={film.movie.posterPath}
                  size="w185"
                  sizes="150px"
                  className="group-hover:ring-brand-orange/50 transition-all"
                />
                <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-brand-charcoal/80 text-foreground text-[11px] font-mono">
                  {film.watchedOn.slice(8, 10)}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** as séries do mês, à parte dos filmes: cada registro com a temporada, a nota e o dia */
function SeriesOfTheMonth({ entries }: { entries: RetrospectiveSeries[] }) {
  const watchedSeries = new Set(entries.map((e) => e.series.id)).size;
  return (
    <section className="pt-20">
      <SectionTitle eyebrow="Fora do cinema" title={watchedSeries === 1 ? "A série do mês" : "As séries do mês"} />
      <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-x-5 gap-y-8">
        {entries.map((entry) => (
          <li key={`${entry.series.id}-${entry.seasonNumber}-${entry.episodeNumber}-${entry.watchedOn}`}>
            <Link href={seriesHref(entry.series)} className="group block">
              <div className="relative">
                <Poster
                  title={entry.series.name}
                  posterPath={entry.series.posterPath}
                  size="w342"
                  sizes="180px"
                  className="group-hover:ring-brand-orange/50 transition-all"
                />
                <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-brand-charcoal/80 text-foreground text-[11px] font-mono">
                  {entry.watchedOn.slice(8, 10)}
                </span>
              </div>
              <p className="mt-3 text-sm font-medium leading-tight group-hover:text-brand-blue transition-colors">{entry.series.name}</p>
              <p className="mt-1 text-xs text-brand-slate">{seasonLabel(entry.seasonNumber, entry.episodeNumber)}</p>
              <div className="flex items-center gap-1.5 mt-1.5">
                {entry.rating !== null && <StarRating rating={toRating(entry.rating)} size={12} />}
                {entry.liked && <HeartIcon size={12} weight="fill" className="text-brand-orange" />}
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ShareFooter({ retro }: { retro: Retrospective }) {
  const story = useStoryImage(`/u/${retro.username}/retrospectiva/${retro.month}/story`, `nitrate-retrospectiva-${retro.month}.png`);
  const [saved, setSaved] = useState(false);

  const shareStory = async () => {
    const file = story.file ?? (await story.load());
    if (file && (await shareStoryFile(file)) === "saved") setSaved(true);
  };

  return (
    <section className="mt-24 rounded-md bg-surface text-foreground p-8 sm:p-12 flex flex-col md:flex-row md:items-center gap-10">
      {/* prévia do story */}
      <div className="w-40 sm:w-48 shrink-0 aspect-9/16 rounded-xl overflow-hidden ring-1 ring-background/10 bg-background/5 relative self-center">
        {story.previewUrl ? (
          <Image src={story.previewUrl} alt="Prévia da imagem para os Stories" fill unoptimized className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-foreground/30">
            <CircleNotchIcon size={24} className="animate-spin" />
          </div>
        )}
      </div>

      <div className="flex-1">
        <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">Compartilhe</span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-medium tracking-tight">Celebre a sua jornada.</h2>
        <p className="mt-2 text-foreground/60 font-light max-w-md">
          A retrospectiva é só sua; o que você compartilha é a imagem. No celular, escolha{" "}
          <strong className="font-medium text-foreground/80">Instagram → Stories</strong> na hora de compartilhar.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={shareStory}
            disabled={story.failed}
            className="flex items-center justify-center gap-2 bg-brand-orange text-white px-7 py-3.5 rounded-full font-semibold hover:bg-brand-orange/90 transition-colors disabled:opacity-50"
          >
            <InstagramLogoIcon size={20} weight="bold" />
            Compartilhar nos Stories
          </button>
        </div>

        {saved && (
          <p className="mt-4 text-sm text-foreground/70">
            Imagem salva. Envie para o celular e poste nos seus Stories.
          </p>
        )}
        {story.failed && (
          <p className="mt-4 text-sm text-red-300">Não foi possível gerar a imagem agora.</p>
        )}
      </div>
    </section>
  );
}
