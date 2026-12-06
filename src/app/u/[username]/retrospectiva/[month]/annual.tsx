"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CaretLeftIcon,
  CaretRightIcon,
  CircleNotchIcon,
  FilmStripIcon,
  HeartIcon,
  InstagramLogoIcon,
} from "@phosphor-icons/react";

import Header from "@/app/components/header";
import { Poster } from "@/app/components/ui/poster";
import { StarRating } from "@/app/components/ui/star-rating";
import { ApiError } from "@/lib/api-client";
import {
  ANNUAL_CARD_LABELS,
  type AnnualCard,
  availableCards,
  busiestMonth,
  countsLabel,
  hasAnyEntry,
  YEAR_PATTERN,
} from "@/lib/annual-retrospective";
import { useFetch } from "@/lib/hooks/use-fetch";
import { videoDuration } from "@/lib/annual-video/scenes";
import { useAnnualVideo } from "@/lib/hooks/use-annual-video";
import { shareStoryFile, useStoryImage } from "@/lib/hooks/use-story-image";
import { getMyAnnualRetrospective, getMyRetrospectiveMonths } from "@/lib/services/retrospective-service";
import type { AnnualRetrospective, MonthCount, RetrospectiveFilm, TopSeries } from "@/lib/types/retrospective";
import type { Series } from "@/types/series";
import { compactDate, monthLabel, shortDate, shortMonthName } from "@/utils/format";
import { toRating } from "@/utils/rating";
import { filmHref } from "@/utils/movie-link";
import { seriesHref } from "@/utils/series-link";
import { PrivateNotice, useOwnerAccess } from "../retrospective-access";
import { Actors, Centered, Favorites, PosterMosaic, RankedBars, RatingChart, SectionTitle } from "../retrospective-sections";

const fetchMonths = () => getMyRetrospectiveMonths();

/** /u/{username}/retrospectiva/2026: o ano inteiro, só para o dono do diário */
export function AnnualRetrospectivePage() {
  const { username, month: year } = useParams<{ username: string; month: string }>();
  const access = useOwnerAccess(username);

  const retro = useFetch(access === "owner" && YEAR_PATTERN.test(year) ? year : null, getMyAnnualRetrospective);
  const months = useFetch(access === "owner" ? "months" : null, fetchMonths);

  // o backend recusa anos fora do intervalo com 400
  const notFound = retro.error instanceof ApiError && (retro.error.status === 404 || retro.error.status === 400);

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
        <YearDossier retro={retro.data} months={months.data ?? []} />
      )}
    </div>
  );
}

function YearDossier({ retro, months }: { retro: AnnualRetrospective; months: string[] }) {
  const firstName = retro.name.split(" ")[0];
  const ongoing = retro.year === new Date().getFullYear();

  // anos com algum registro, do mais recente para o mais antigo (os meses já vêm nessa ordem)
  const years = [...new Set(months.map((m) => Number(m.slice(0, 4))))];
  const index = years.indexOf(retro.year);
  const newer = index > 0 ? years[index - 1] : null;
  const older = index >= 0 && index < years.length - 1 ? years[index + 1] : null;

  return (
    <main>
      {/* capa */}
      <section className="relative overflow-hidden bg-brand-charcoal text-foreground pt-36 sm:pt-40 pb-16 sm:pb-20 px-6 md:px-12 xl:px-24">
        <PosterMosaic
          posterPaths={[
            ...retro.favorites.map((f) => f.movie.posterPath),
            ...retro.topSeries.map((s) => s.series.posterPath),
            retro.firstFilm?.movie.posterPath ?? null,
            retro.lastFilm?.movie.posterPath ?? null,
          ]}
        />
        <div className="relative max-w-[1400px] mx-auto">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-bold tracking-[0.25em] uppercase text-brand-orange">
              Retrospectiva anual · Nitrate
            </span>
            <YearNav username={retro.username} newer={newer} older={older} />
          </div>

          <h1 className="mt-6 text-8xl sm:text-9xl md:text-[12rem] font-semibold tracking-tighter leading-[0.85]">
            {retro.year}
          </h1>

          <div className="mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-8">
            <div className="max-w-md">
              <p className="text-lg sm:text-xl text-foreground/70 font-light">
                O ano de{" "}
                <Link href={`/u/${retro.username}`} className="font-medium text-foreground hover:text-brand-orange transition-colors">
                  {firstName}
                </Link>{" "}
                no cinema.
              </p>
              {ongoing && (
                <p className="mt-2 text-sm text-foreground/50">
                  O ano ainda não acabou: os números mudam até 31 de dezembro.
                </p>
              )}
            </div>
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
        {!hasAnyEntry(retro) ? (
          <div className="py-24 text-center text-brand-slate/60">
            <p className="text-lg">Nenhum filme ou série registrado em {retro.year}.</p>
            <Link href="/movies" className="inline-block mt-4 font-medium text-brand-blue hover:underline">
              Explorar filmes
            </Link>
          </div>
        ) : (
          <>
            <StatsStrip retro={retro} />
            <YearHighlights film={retro.favorites[0] ?? null} series={retro.topSeries[0] ?? null} />
            {retro.favorites.length > 1 && (
              <Favorites
                films={retro.favorites}
                eyebrow="Pelas suas notas"
                title={`Seus ${retro.favorites.length} favoritos do ano`}
                restClassName="sm:grid-cols-4 lg:grid-cols-5"
              />
            )}
            <MonthByMonth retro={retro} />

            {(retro.topDirectors.length > 0 || retro.topGenres.length > 0) && (
              <div className="grid lg:grid-cols-2 gap-x-16 gap-y-20 pt-20">
                {retro.topDirectors.length > 0 && (
                  <RankedBars eyebrow="Atrás das câmeras" title="Diretores do ano" items={retro.topDirectors} unit="filme" />
                )}
                {retro.topGenres.length > 0 && (
                  <RankedBars
                    eyebrow="Seu humor do ano"
                    title="Gêneros mais frequentes"
                    items={retro.topGenres}
                    unit="filme"
                    total={retro.filmsCount}
                  />
                )}
              </div>
            )}

            {retro.topActors.length > 0 && <Actors items={retro.topActors} />}
            {retro.averageRating !== null && <RatingChart distribution={retro.ratingDistribution} />}
            {retro.seriesCount > 0 && <YearSeries retro={retro} />}
          </>
        )}

        {availableCards(retro).length > 0 && <ShareGallery retro={retro} />}
      </div>
    </main>
  );
}

function YearNav({ username, newer, older }: { username: string; newer: number | null; older: number | null }) {
  const base = "p-2 rounded-full border border-background/20 transition-colors";
  return (
    <nav aria-label="Outros anos" className="flex gap-2">
      {older ? (
        <Link href={`/u/${username}/retrospectiva/${older}`} className={`${base} hover:border-brand-orange hover:text-brand-orange`} aria-label={`Retrospectiva de ${older}`}>
          <CaretLeftIcon size={18} />
        </Link>
      ) : (
        <span className={`${base} opacity-30`} aria-hidden="true"><CaretLeftIcon size={18} /></span>
      )}
      {newer ? (
        <Link href={`/u/${username}/retrospectiva/${newer}`} className={`${base} hover:border-brand-orange hover:text-brand-orange`} aria-label={`Retrospectiva de ${newer}`}>
          <CaretRightIcon size={18} />
        </Link>
      ) : (
        <span className={`${base} opacity-30`} aria-hidden="true"><CaretRightIcon size={18} /></span>
      )}
    </nav>
  );
}

function StatsStrip({ retro }: { retro: AnnualRetrospective }) {
  const stats: [string, React.ReactNode][] = [
    ["Filmes", retro.filmsCount],
    ["Dias de sessão", retro.daysWatched],
    // "Reviews" e não "Reviews escritas": com seis colunas, o rótulo longo quebra e desalinha os números
    ["Reviews", retro.reviewsCount],
    ["Curtidos", retro.likesCount],
    ["Reassistidos", retro.rewatchCount],
    ["Nota média", retro.averageRating !== null ? retro.averageRating.toLocaleString("pt-BR") : "—"],
  ];
  return (
    <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-b border-foreground/10">
      {stats.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse py-10 lg:px-6 lg:first:pl-0 lg:border-l lg:first:border-l-0 border-foreground/10">
          <dt className="text-xs uppercase tracking-[0.15em] text-brand-slate/60 mt-2">{label}</dt>
          <dd className="text-4xl sm:text-5xl font-semibold tracking-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** filme do ano e série do ano, lado a lado */
function YearHighlights({ film, series }: { film: RetrospectiveFilm | null; series: TopSeries | null }) {
  if (!film && !series) return null;
  return (
    <section className="pt-20">
      <SectionTitle eyebrow="O melhor do ano" title={film && series ? "Filme e série do ano" : film ? "Filme do ano" : "Série do ano"} />
      <div className="grid md:grid-cols-2 gap-6">
        {film && (
          <HighlightCard
            label="Filme do ano"
            href={filmHref(film.movie)}
            title={film.movie.title}
            posterPath={film.movie.posterPath}
            subtitle={film.movie.director}
            rating={film.rating}
            liked={film.liked}
          />
        )}
        {series && (
          <HighlightCard
            label="Série do ano"
            href={seriesHref(series.series)}
            title={series.series.name}
            posterPath={series.series.posterPath}
            subtitle={`${series.entries} ${series.entries === 1 ? "registro" : "registros"} no ano`}
            rating={series.rating}
            liked={series.liked}
          />
        )}
      </div>
    </section>
  );
}

function HighlightCard({ label, href, title, posterPath, subtitle, rating, liked }: {
  label: string;
  href: string;
  title: string;
  posterPath: string | null;
  subtitle: string | null;
  rating: number | null;
  liked: boolean;
}) {
  return (
    <Link href={href} className="group flex gap-6 rounded-md bg-surface p-5 sm:p-6 hover:bg-surface-strong transition-colors">
      <div className="w-28 sm:w-36 shrink-0">
        <Poster title={title} posterPath={posterPath} size="w342" sizes="144px" className="group-hover:ring-brand-orange/50 transition-all" />
      </div>
      <div className="flex flex-col justify-center min-w-0">
        <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">{label}</span>
        <p className="mt-2 text-2xl sm:text-3xl font-medium tracking-tight leading-tight group-hover:text-brand-blue transition-colors">
          {title}
        </p>
        {subtitle && <p className="mt-1.5 text-sm text-brand-slate">{subtitle}</p>}
        <div className="flex items-center gap-2 mt-3">
          {rating !== null && <StarRating rating={toRating(rating)} size={16} />}
          {liked && <HeartIcon size={15} weight="fill" className="text-brand-orange" />}
        </div>
      </div>
    </Link>
  );
}

/** barras dos 12 meses (filmes e séries empilhados); cada mês leva à retrospectiva dele */
function MonthByMonth({ retro }: { retro: AnnualRetrospective }) {
  const busiest = busiestMonth(retro.months);
  const max = Math.max(1, ...retro.months.map((m) => m.films + m.series));
  const { firstFilm, lastFilm } = retro;

  return (
    <section className="pt-20">
      <SectionTitle eyebrow="Seu ritmo" title="Mês a mês" />
      {busiest && (
        <p className="-mt-4 mb-8 text-brand-slate max-w-2xl">
          Seu mês mais cinéfilo foi <strong className="font-medium text-foreground">{monthLabel(busiest.month).split(" de ")[0]}</strong>,
          com {countsLabel(busiest.films, busiest.series)}.
          {firstFilm && lastFilm && retro.filmsCount > 1 && (
            <>
              {" "}Você abriu o ano com <FilmLink film={firstFilm} /> e fechou com <FilmLink film={lastFilm} />.
            </>
          )}
        </p>
      )}
      <ol className="flex items-end gap-1.5 sm:gap-3 h-56">
        {retro.months.map((m) => (
          <MonthBar key={m.month} month={m} max={max} highlight={m === busiest} username={retro.username} />
        ))}
      </ol>
      {retro.seriesEntriesCount > 0 && (
        <div className="mt-4 flex gap-5 text-xs text-brand-slate">
          <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-brand-orange" /> Filmes</span>
          <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-brand-slate/40" /> Registros de série</span>
        </div>
      )}
    </section>
  );
}

function MonthBar({ month, max, highlight, username }: { month: MonthCount; max: number; highlight: boolean; username: string }) {
  const total = month.films + month.series;
  const bar = (
    <>
      {total > 0 && (
        <span className={`text-xs font-mono ${highlight ? "text-brand-orange font-semibold" : "text-brand-slate/60"}`}>{total}</span>
      )}
      <div className="w-full flex flex-col justify-end rounded-t-md overflow-hidden" style={{ height: total > 0 ? `${(total / max) * 100}%` : "4px" }}>
        {total === 0 && <div className="h-full bg-foreground/5" />}
        {month.series > 0 && <div className="bg-brand-slate/40" style={{ height: `${(month.series / total) * 100}%` }} />}
        {month.films > 0 && (
          <div className={highlight ? "bg-brand-orange" : "bg-brand-orange/70"} style={{ height: `${(month.films / total) * 100}%` }} />
        )}
      </div>
      <span className={`text-[11px] font-mono ${highlight ? "text-foreground" : "text-brand-slate/50"}`}>{shortMonthName(month.month)}</span>
    </>
  );
  const className = "flex-1 flex flex-col items-center justify-end h-full gap-2";
  return (
    <li className="flex-1 h-full">
      {total > 0 ? (
        <Link
          href={`/u/${username}/retrospectiva/${month.month}`}
          title={`${monthLabel(month.month)}: ${countsLabel(month.films, month.series)}`}
          className={`${className} group hover:opacity-80 transition-opacity`}
        >
          {bar}
        </Link>
      ) : (
        <div className={className}>{bar}</div>
      )}
    </li>
  );
}

function FilmLink({ film }: { film: RetrospectiveFilm }) {
  return (
    <>
      <Link href={filmHref(film.movie)} className="font-medium text-foreground hover:text-brand-blue transition-colors">
        {film.movie.title}
      </Link>{" "}
      <span className="text-brand-slate/60">({compactDate(film.watchedOn)})</span>
    </>
  );
}

/** o ano em séries: números, a mais acompanhada, o dia de maratona, as séries do ano, gêneros e criadores */
function YearSeries({ retro }: { retro: AnnualRetrospective }) {
  // sem os números das séries (backend anterior a eles), a seção fica só com as séries do ano
  const stats = retro.seriesStats;
  const numbers: [string, React.ReactNode][] = stats
    ? [
        ["Séries", retro.seriesCount],
        ["Episódios", stats.episodes],
        ["Temporadas", stats.seasons],
        ["Séries inteiras", stats.completeSeries],
        ["Nota média", stats.averageRating !== null ? stats.averageRating.toLocaleString("pt-BR") : "—"],
      ]
    : [];
  const mostWatched = stats?.mostWatched ?? null;
  const binge = stats?.bingeDay ?? null;
  const genres = stats?.topGenres ?? [];
  const creators = stats?.topCreators ?? [];

  return (
    <section className="pt-20">
      <SectionTitle eyebrow="Fora do cinema" title="Seu ano em séries" />
      {numbers.length > 0 && (
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-y border-foreground/10">
          {numbers.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse py-8 lg:px-6 lg:first:pl-0 lg:border-l lg:first:border-l-0 border-foreground/10">
              <dt className="text-xs uppercase tracking-[0.15em] text-brand-slate/60 mt-2">{label}</dt>
              <dd className="text-3xl sm:text-4xl font-semibold tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {(mostWatched || binge) && (
        <div className="grid md:grid-cols-2 gap-6 mt-10">
          {mostWatched && (
            <SeriesFact
              label="A mais acompanhada"
              series={mostWatched.series}
              text={`${mostWatched.entries} ${mostWatched.entries === 1 ? "registro" : "registros"} no ano`}
            />
          )}
          {binge && (
            <SeriesFact
              label={`Dia de maratona · ${shortDate(binge.date)}`}
              series={binge.series}
              // o nome da série já está no cartão: o texto só diz quanto do dia foi dela
              text={
                binge.seriesEntries === binge.entries
                  ? `${binge.entries} registros no mesmo dia`
                  : `${binge.entries} registros de série no mesmo dia, ${binge.seriesEntries} desta série`
              }
            />
          )}
        </div>
      )}

      {retro.topSeries.length > 1 && (
        <ol className={`${numbers.length > 0 ? "mt-14" : ""} grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-8`}>
          {retro.topSeries.map((entry, i) => (
            <li key={entry.series.id}>
              <Link href={seriesHref(entry.series)} className="group block">
                <div className="relative">
                  <Poster
                    title={entry.series.name}
                    posterPath={entry.series.posterPath}
                    size="w342"
                    sizes="220px"
                    className="group-hover:ring-brand-orange/50 transition-all"
                  />
                  <span className="absolute -top-3 -left-3 flex items-center justify-center w-8 h-8 rounded-full bg-brand-orange text-white text-sm font-semibold shadow-lg">
                    {i + 1}
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium leading-tight group-hover:text-brand-blue transition-colors">{entry.series.name}</p>
                <p className="mt-1 text-xs text-brand-slate">
                  {entry.entries} {entry.entries === 1 ? "registro" : "registros"}
                </p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  {entry.rating !== null && <StarRating rating={toRating(entry.rating)} size={12} />}
                  {entry.liked && <HeartIcon size={12} weight="fill" className="text-brand-orange" />}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}

      {(genres.length > 0 || creators.length > 0) && (
        <div className="grid lg:grid-cols-2 gap-x-16 gap-y-16 pt-16">
          {genres.length > 0 && (
            <RankedBars eyebrow="O que você maratonou" title="Gêneros das séries" items={genres} unit="série" total={retro.seriesCount} />
          )}
          {creators.length > 0 && (
            <RankedBars eyebrow="Quem está por trás" title="Criadores do ano" items={creators} unit="série" />
          )}
        </div>
      )}
    </section>
  );
}

function SeriesFact({ label, series, text }: { label: string; series: Series; text: string }) {
  return (
    <Link href={seriesHref(series)} className="group flex items-center gap-5 rounded-md bg-surface p-5 hover:bg-surface-strong transition-colors">
      <div className="w-20 shrink-0">
        <Poster title={series.name} posterPath={series.posterPath} size="w185" sizes="80px" />
      </div>
      <div className="min-w-0">
        <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">{label}</span>
        <p className="mt-1.5 text-xl font-medium tracking-tight leading-tight group-hover:text-brand-blue transition-colors">{series.name}</p>
        <p className="mt-1 text-sm text-brand-slate">{text}</p>
      </div>
    </Link>
  );
}

type ShareOption = AnnualCard | "video";

/**
 * As imagens e o vídeo para os Stories: um de cada vez, escolhido nas abas, para não gerar tudo de
 * uma vez. O vídeo só aparece nos aparelhos que conseguem gravá-lo (WebCodecs).
 */
function ShareGallery({ retro }: { retro: AnnualRetrospective }) {
  const cards = availableCards(retro);
  const [option, setOption] = useState<ShareOption>(cards[0]);
  const isVideo = option === "video";
  const base = `/u/${retro.username}/retrospectiva/${retro.year}/story`;
  const story = useStoryImage(
    isVideo ? null : option === "resumo" ? base : `${base}?card=${option}`,
    `nitrate-retrospectiva-${retro.year}-${option}.png`,
  );
  // o ref à parte: o resto do objeto é estado de render, o ref não
  const { canvasRef, ...video } = useAnnualVideo(retro, isVideo);
  const [saved, setSaved] = useState(false);
  const options: ShareOption[] = video.supported ? [...cards, "video"] : cards;

  const share = async () => {
    const file = isVideo ? video.file : (story.file ?? (await story.load()));
    if (file && (await shareStoryFile(file)) === "saved") setSaved(true);
  };

  return (
    <section className="mt-24 rounded-md bg-surface text-foreground p-8 sm:p-12 flex flex-col md:flex-row md:items-center gap-10">
      {/* prévia do que está escolhido */}
      <div className="w-48 sm:w-56 shrink-0 aspect-9/16 rounded-xl overflow-hidden ring-1 ring-background/10 bg-background/5 relative self-center">
        {isVideo ? (
          video.url ? (
            <video src={video.url} autoPlay loop muted playsInline controls className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <>
              {/* o canvas mostra a abertura antes de gerar e os quadros sendo gravados durante */}
              <canvas ref={canvasRef} aria-label="Prévia do vídeo da retrospectiva" className="absolute inset-0 w-full h-full" />
              {!video.ready && (
                <div className="absolute inset-0 flex items-center justify-center text-foreground/30">
                  <CircleNotchIcon size={24} className="animate-spin" />
                </div>
              )}
              {video.status === "rendering" && (
                <div className="absolute inset-x-0 bottom-0 h-1.5 bg-background/30">
                  <div className="h-full bg-brand-orange transition-[width]" style={{ width: `${Math.round(video.progress * 100)}%` }} />
                </div>
              )}
            </>
          )
        ) : story.previewUrl ? (
          <Image src={story.previewUrl} alt={`Prévia da imagem ${ANNUAL_CARD_LABELS[option]} para os Stories`} fill unoptimized className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-foreground/30">
            {story.failed ? <span className="text-sm px-4 text-center">Prévia indisponível</span> : <CircleNotchIcon size={24} className="animate-spin" />}
          </div>
        )}
      </div>

      <div className="flex-1">
        <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">Compartilhe</span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-medium tracking-tight">
          Seu {retro.year} em {cards.length === 1 ? "uma imagem" : `${cards.length} imagens`}
          {video.supported ? " e um vídeo" : ""}.
        </h2>
        <p className="mt-2 text-foreground/60 font-light max-w-md">
          {isVideo
            ? `${videoDuration(retro)} segundos do seu ano, gerados aqui mesmo no seu aparelho, sem sair dele. `
            : "A retrospectiva é só sua; o que você compartilha são as imagens. "}
          No celular, escolha <strong className="font-medium text-foreground/80">Instagram → Stories</strong> na hora de compartilhar.
        </p>

        {options.length > 1 && (
          <div role="tablist" aria-label="Imagens e vídeo da retrospectiva" className="mt-6 flex flex-wrap gap-2">
            {options.map((o) => (
              <button
                key={o}
                role="tab"
                aria-selected={o === option}
                onClick={() => {
                  setOption(o);
                  setSaved(false);
                }}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                  o === option
                    ? "border-brand-orange bg-brand-orange/10 text-brand-orange"
                    : "border-foreground/15 text-foreground/70 hover:border-foreground/40 hover:text-foreground"
                }`}
              >
                {o === "video" ? "Vídeo" : ANNUAL_CARD_LABELS[o]}
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {isVideo && video.status !== "done" ? (
            <button
              onClick={video.start}
              disabled={!video.ready || video.status === "rendering"}
              className="flex items-center justify-center gap-2 bg-brand-orange text-white px-7 py-3.5 rounded-full font-semibold hover:bg-brand-orange/90 transition-colors disabled:opacity-50"
            >
              {video.status === "rendering" ? (
                <>
                  <CircleNotchIcon size={20} className="animate-spin" />
                  Gerando… {Math.round(video.progress * 100)}%
                </>
              ) : (
                <>
                  <FilmStripIcon size={20} weight="bold" />
                  {video.status === "failed" ? "Tentar de novo" : "Gerar vídeo"}
                </>
              )}
            </button>
          ) : (
            <button
              onClick={share}
              disabled={!isVideo && story.failed}
              className="flex items-center justify-center gap-2 bg-brand-orange text-white px-7 py-3.5 rounded-full font-semibold hover:bg-brand-orange/90 transition-colors disabled:opacity-50"
            >
              <InstagramLogoIcon size={20} weight="bold" />
              Compartilhar nos Stories
            </button>
          )}
        </div>

        {saved && (
          <p className="mt-4 text-sm text-foreground/70">
            {isVideo ? "Vídeo salvo" : "Imagem salva"}. Envie para o celular e poste nos seus Stories.
          </p>
        )}
        {!isVideo && story.failed && (
          <p className="mt-4 text-sm text-red-300">Não foi possível gerar a imagem agora.</p>
        )}
        {isVideo && video.status === "failed" && (
          <p className="mt-4 text-sm text-red-300">Não foi possível gerar o vídeo neste aparelho. As imagens continuam disponíveis.</p>
        )}
      </div>
    </section>
  );
}
