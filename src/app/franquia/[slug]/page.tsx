"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRightIcon, CircleNotchIcon, QuestionIcon, StarIcon, TelevisionSimpleIcon } from "@phosphor-icons/react";

import Header from "@/app/components/header";
import { MovieGrid, type MovieGridItem } from "@/app/components/movie-grid";
import { PersonPhoto } from "@/app/components/ui/person-photo";
import { Poster } from "@/app/components/ui/poster";
import { SectionHeading } from "@/app/components/ui/section-heading";
import { formatScore } from "@/app/components/ui/rating-meter";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getFranchise, getFranchiseProgress } from "@/lib/services/franchise-service";
import {
  FRANCHISE_SOURCE_LABEL,
  FRANCHISE_TYPE_LABEL,
  franchiseMeta,
  type Franchise,
  type FranchiseCatalogCard,
  type FranchiseEra,
  type FranchiseFilm,
  type FranchisePart,
  type FranchiseProgress,
  type FranchiseRelation,
  type FranchiseRelationType,
  type FranchiseSeries,
} from "@/types/franchise";
import { franchiseHref } from "@/utils/franchise-link";
import { todayIso } from "@/utils/format";
import { movieHref } from "@/utils/movie-link";
import { seriesHref } from "@/utils/series-link";
import { backdropUrl } from "@/utils/poster";
import { personHref } from "@/utils/person-link";

export default function FranchisePage() {
  const params = useParams<{ slug: string }>();
  const ref = /^[a-z0-9-]{1,120}$/.test(params.slug) ? params.slug : null;
  const franchise = useFetch(ref, getFranchise);
  const { status } = useAuth();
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
        />
      )}
    </div>
  );
}

const isUpcoming = (film: FranchiseFilm, today: string) => !film.releaseDate || film.releaseDate > today;
// conta no progresso e na relíquia da franquia: da série oficial e não só de uma parte
const countsInFranchise = (film: FranchiseFilm) => !film.unofficial && !film.partOnly;

type Order = "release" | "story";

function FranchiseView({ franchise, progress, signedOut }: {
  franchise: Franchise;
  progress: FranchiseProgress | null;
  signedOut: boolean;
}) {
  const today = todayIso();
  const { films } = franchise;
  const seen = useMemo(() => new Set(progress?.watchedTmdbIds ?? []), [progress]);
  const seenSeries = useMemo(() => new Set(progress?.watchedSeriesTmdbIds ?? []), [progress]);
  const series = franchise.series ?? [];
  const catalog = franchise.catalog ?? null;
  const relations = franchise.relations ?? [];
  const eras = franchise.eras ?? [];
  const chronology = franchise.chronology ?? [];
  const parts = franchise.parts ?? [];
  const [order, setOrder] = useState<Order>("release");
  const story = order === "story" && chronology.length > 0;
  // os da série oficial: só eles são numerados e contam no progresso (os só de uma parte contam no dela)
  const official = films.filter(countsInFranchise);
  // a parte de cada filme que não conta na franquia: o nome dela vai no lugar do número
  const partOf = new Map(parts.flatMap((p) => p.films.map((id) => [id, p.name] as const)));
  const released = official.filter((f) => !isUpcoming(f, today));
  // na ordem da história, o próximo segue a linha do tempo
  const watchOrder = story
    ? chronology.flatMap((c) => (c.type === "MOVIE" ? released.filter((f) => f.tmdbId === c.tmdbId) : []))
    : released;
  // o primeiro já lançado que você ainda não viu
  const next = progress ? watchOrder.find((f) => !seen.has(f.tmdbId)) : undefined;

  const years = films.map((f) => f.releaseYear).filter((y): y is number => y !== null);
  const span = years.length === 0 ? null : years[0] === years.at(-1) ? `${years[0]}` : `${years[0]}–${years.at(-1)}`;
  const backdrop = backdropUrl(franchise.backdropPath, "original");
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
    ) : film.partOnly ? (
      <span className="text-brand-slate/80">{partOf.get(film.tmdbId) ?? "Parte da franquia"}</span>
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

  const seriesItem = (show: FranchiseSeries): MovieGridItem => ({
    movie: { id: show.id ?? `tmdb-tv-${show.tmdbId}`, title: show.name, posterPath: show.posterPath, releaseYear: show.firstAirYear },
    href: seriesHref(show),
    watched: seenSeries.has(show.tmdbId),
    // o selo de série de todo pôster (lista, watchlist), para não passar por filme no meio deles
    badge: (
      <>
        <TelevisionSimpleIcon size={11} weight="bold" className="text-brand-orange" /> Série
      </>
    ),
    subtitle: show.nitrateRating !== null && (
      <span className="inline-flex items-center gap-0.5 text-foreground/70" title={`${show.nitrateRatings} ${show.nitrateRatings === 1 ? "nota" : "notas"} no Nitrate`}>
        <StarIcon size={10} weight="fill" className="text-brand-orange" />
        {formatScore(Math.round(show.nitrateRating * 10) / 10)}
      </span>
    ),
  });

  // na ordem da história as séries entram na linha do tempo; as que ficam de fora (antologias, Legends) seguem à parte
  const inStory = (type: "MOVIE" | "SERIES", tmdbId: number) => chronology.some((c) => c.type === type && c.tmdbId === tmdbId);
  const filmsOutside = story ? films.filter((f) => !inStory("MOVIE", f.tmdbId)) : [];
  const seriesOutside = story ? series.filter((s) => !inStory("SERIES", s.tmdbId)) : series;

  return (
    <>
      <div className="relative h-[340px] lg:h-[420px] -mb-[220px] lg:-mb-[260px]">
        {backdrop && <Image src={backdrop} alt="" fill priority sizes="100vw" quality={85} className="object-cover object-[center_30%] opacity-30" />}
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/70 to-background/20" />
      </div>

      <main className="relative pb-24 px-6 md:px-12 xl:px-24 max-w-[1400px] mx-auto">
        <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">
          {catalog ? FRANCHISE_TYPE_LABEL[catalog.type] : "Franquia"}
        </span>
        <div className="mt-2 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
          <div className="min-w-0">
            <h1 className="font-serif text-5xl sm:text-6xl font-semibold tracking-tight leading-none text-balance">{franchise.name}</h1>
            <p className="mt-3 text-sm text-brand-slate">
              {films.length} {films.length === 1 ? "filme" : "filmes"}
              {actors > 1 ? <> · {actors} atores no papel</> : span && <> · {span}</>}
              {catalog?.studio && <> · {catalog.studio}</>}
            </p>
            <Lineage relations={relations} />
            {franchise.overview && (
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-foreground/70 line-clamp-3">{franchise.overview}</p>
            )}
            {catalog && <CatalogCard catalog={catalog} name={franchise.name} />}
          </div>

          <div className="w-full md:w-80 shrink-0">
            {progress && progress.total > 0 ? (
              <ProgressPanel franchise={franchise} progress={progress} seen={seen} next={next} today={today} />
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

        {chronology.length > 0 && (
          <div className="mt-12 flex gap-2 overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0 [scrollbar-width:none]">
            <EraChip label="Ordem de lançamento" active={!story} onClick={() => setOrder("release")} />
            <EraChip label="Ordem da história" active={story} onClick={() => setOrder("story")} />
          </div>
        )}

        {story ? (
          <StoryOrder franchise={franchise} filmItem={filmItem} seriesItem={seriesItem} />
        ) : parts.length > 0 ? (
          <PartSections
            franchise={franchise}
            parts={parts}
            seen={seen}
            today={today}
            progress={progress}
            filmItem={filmItem}
            spaced={chronology.length > 0}
          />
        ) : eras.length > 0 ? (
          <EraSections
            franchise={franchise}
            eras={eras}
            seen={seen}
            today={today}
            progress={progress}
            filmItem={filmItem}
          />
        ) : (
          <div className={chronology.length > 0 ? "mt-8" : "mt-12"}>
            <MovieGrid showTitles variant="five" items={films.map(filmItem)} />
          </div>
        )}

        {/* as séries não contam no progresso: ficam à parte, depois dos filmes */}
        {filmsOutside.length + seriesOutside.length > 0 && (
          <section className="mt-16">
            <SectionHeading
              title={story ? "Fora da linha do tempo" : "Séries"}
              count={filmsOutside.length + seriesOutside.length}
            />
            <MovieGrid
              showTitles
              variant="five"
              items={[...filmsOutside.map(filmItem), ...seriesOutside.map(seriesItem)]}
            />
          </section>
        )}

        <RelatedFranchises relations={relations} universe={catalog?.type === "UNIVERSO"} />
      </main>
    </>
  );
}

/** a origem da franquia, logo abaixo do título: de que universo ou franquia é parte, de quem é spin-off */
function Lineage({ relations }: { relations: FranchiseRelation[] }) {
  const parents = relations.filter((r) => r.type === "PART_OF");
  const origin = relations.find((r) => r.type === "SPIN_OFF_OF");
  if (parents.length === 0 && !origin) return null;

  const link = (r: FranchiseRelation) => (
    <Link key={r.franchise.slug} href={franchiseHref(r.franchise)} className="font-medium text-foreground/85 hover:text-brand-orange transition-colors">
      {r.franchise.name}
    </Link>
  );
  return (
    <p className="mt-2 text-sm text-brand-slate">
      {parents.length > 0 && (
        <>
          Parte de{" "}
          {parents.map((r, i) => (
            <span key={r.franchise.slug}>{i > 0 && (i === parents.length - 1 ? " e " : ", ")}{link(r)}</span>
          ))}
        </>
      )}
      {parents.length > 0 && origin && " · "}
      {origin && <>Derivada de {link(origin)}</>}
    </p>
  );
}

/** a ficha do catálogo: nome original, de onde veio e os gêneros */
function CatalogCard({ catalog, name }: { catalog: FranchiseCatalogCard; name: string }) {
  const source = FRANCHISE_SOURCE_LABEL[catalog.source];
  const chips = [
    catalog.originalName && catalog.originalName !== name ? catalog.originalName : null,
    source,
    ...catalog.genres,
  ].filter((c): c is string => Boolean(c));
  if (chips.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-1.5">
      {chips.map((chip, i) => (
        <li
          key={chip}
          className={`h-7 inline-flex items-center rounded-full px-3 text-[12px] ring-1 ${i === 0 && chip === catalog.originalName ? "italic text-foreground/75 ring-foreground/15" : "text-brand-slate ring-foreground/10"}`}
        >
          {chip}
        </li>
      ))}
    </ul>
  );
}

// a ordem das seções e o título de cada uma; CONTAINS muda no universo ("Franquias do universo")
const RELATION_SECTIONS: { type: FranchiseRelationType; title: string }[] = [
  { type: "CONTAINS", title: "Sagas da franquia" },
  { type: "PART_OF", title: "Faz parte de" },
  { type: "FEATURES", title: "Também aparecem neste universo" },
  { type: "APPEARS_IN", title: "Também aparece em" },
  { type: "SPIN_OFF_OF", title: "Derivada de" },
  { type: "HAS_SPIN_OFF", title: "Spin-offs" },
  { type: "SAME_UNIVERSE", title: "No mesmo universo" },
  { type: "CROSSOVER", title: "Crossovers" },
];

/** as franquias ligadas a esta, uma seção por tipo de relação */
function RelatedFranchises({ relations, universe }: { relations: FranchiseRelation[]; universe: boolean }) {
  if (relations.length === 0) return null;
  return (
    <div className="mt-16 flex flex-col gap-12">
      {RELATION_SECTIONS.map(({ type, title }) => {
        const group = relations.filter((r) => r.type === type);
        if (group.length === 0) return null;
        return (
          <section key={type}>
            <SectionHeading title={type === "CONTAINS" && universe ? "Franquias do universo" : title} count={group.length} />
            <MovieGrid
              showTitles
              variant="five"
              items={group.map(({ franchise }) => ({
                movie: { id: franchise.slug, title: franchise.name, posterPath: franchise.posterPath },
                href: franchiseHref(franchise),
                subtitle: <span>{franchiseMeta(franchise, "Franquia")}</span>,
              }))}
            />
          </section>
        );
      })}
    </div>
  );
}

/** uma fatia por filme: verde se você viu, cinza se falta, tracejada se ainda não estreou */
function ProgressPanel({ franchise, progress, seen, next, today }: {
  franchise: Franchise;
  progress: FranchiseProgress;
  seen: Set<number>;
  next: FranchiseFilm | undefined;
  today: string;
}) {
  const { watched, total } = progress;
  const complete = watched >= total;

  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-foreground/90">{complete ? `Você viu todos os ${total}` : `Você viu ${watched} de ${total}`}</span>
        <span className="text-brand-slate tabular-nums">{Math.floor((watched / total) * 100)}%</span>
      </div>
      <div className="mt-2.5 flex gap-1">
        {franchise.films.filter(countsInFranchise).map((film) => (
          <span
            key={film.tmdbId}
            title={film.title}
            className={`h-1.5 flex-1 rounded-full ${seen.has(film.tmdbId) ? "bg-brand-emerald" : isUpcoming(film, today) ? "border border-dashed border-foreground/25" : "bg-foreground/15"}`}
          />
        ))}
      </div>

      {/* as relíquias ficam só na aba Conquistas do perfil (e chegam como notificação) */}
      {next && (
        <Link
          href={movieHref(next)}
          className="group mt-4 flex items-center gap-3 rounded-lg bg-surface ring-1 ring-foreground/[0.06] p-2 pr-3.5 hover:ring-foreground/15 transition-colors"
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

/** os filmes e as séries na ordem em que a história acontece, numa grade só */
function StoryOrder({ franchise, filmItem, seriesItem }: {
  franchise: Franchise;
  filmItem: FilmItem;
  seriesItem: (show: FranchiseSeries) => MovieGridItem;
}) {
  const films = new Map(franchise.films.map((f) => [f.tmdbId, f]));
  const series = new Map((franchise.series ?? []).map((s) => [s.tmdbId, s]));
  const items = (franchise.chronology ?? []).flatMap((c) => {
    if (c.type === "MOVIE") {
      const film = films.get(c.tmdbId);
      return film ? [filmItem(film)] : [];
    }
    const show = series.get(c.tmdbId);
    return show ? [seriesItem(show)] : [];
  });

  return (
    <div className="mt-8">
      <MovieGrid showTitles variant="five" items={items} />
    </div>
  );
}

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

function EraSection({ era, films, seen, today, progress, filmItem }: {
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

        {era.actorName && counted.length > 0 && progress && (
          <div className="sm:w-60">
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="text-foreground/80">{watched === counted.length ? `Você viu todos os ${watched}` : `Você viu ${watched} de ${counted.length}`}</span>
              <span className="text-brand-slate tabular-nums">{Math.floor((watched / counted.length) * 100)}%</span>
            </div>
            <div className="mt-2 flex gap-1">
              {counted.map((film) => (
                <span key={film.tmdbId} title={film.title} className={`h-1.5 flex-1 rounded-full ${seen.has(film.tmdbId) ? "bg-brand-emerald" : "bg-foreground/15"}`} />
              ))}
            </div>
          </div>
        )}
      </div>

      <MovieGrid showTitles variant="five" items={films.map(filmItem)} />
    </section>
  );
}

/**
 * As partes da franquia (Homem de Ferro no MCU, Animais Fantásticos em Harry Potter): atalhos para
 * ver todos os filmes, só os da franquia ou só os de uma parte, cada uma com o próprio progresso, que
 * vale a relíquia dela sem precisar completar a franquia toda.
 */
function PartSections({ franchise, parts, seen, today, progress, filmItem, spaced }: {
  franchise: Franchise;
  parts: FranchisePart[];
  seen: Set<number>;
  today: string;
  progress: FranchiseProgress | null;
  filmItem: FilmItem;
  spaced: boolean;
}) {
  const [active, setActive] = useState<string | null>(null);
  const byId = new Map(franchise.films.map((f) => [f.tmdbId, f]));
  // num universo toda parte conta nele: "só os da franquia" seria a lista toda de novo
  const core = franchise.films.filter((f) => !f.partOnly);
  const hasCore = core.length < franchise.films.length;
  const part = parts.find((p) => p.slug === active);
  const shown = active === null ? franchise.films
    : part ? part.films.map((id) => byId.get(id)).filter((f): f is FranchiseFilm => f !== undefined)
    : core;
  const partProgress = part ? progress?.parts?.find((p) => p.slug === part.slug) : undefined;

  return (
    <>
      <div className={`${spaced ? "mt-4" : "mt-12"} flex gap-2 overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0 [scrollbar-width:none]`}>
        <EraChip label="Todos os filmes" active={active === null} onClick={() => setActive(null)} />
        {hasCore && <EraChip label={franchise.name} active={active === "core"} onClick={() => setActive("core")} />}
        {parts.map((p) => (
          <EraChip key={p.slug} label={p.name} active={active === p.slug} onClick={() => setActive(p.slug)} />
        ))}
      </div>

      {active === null ? (
        <div className="mt-8">
          <MovieGrid showTitles variant="five" items={franchise.films.map(filmItem)} />
        </div>
      ) : (
        <section className="mt-10">
          <PartHeader
            label={part ? "Parte da franquia" : FRANCHISE_TYPE_LABEL[franchise.catalog?.type ?? "FRANQUIA"]}
            name={part?.name ?? franchise.name}
            films={shown}
            seen={seen}
            today={today}
            watched={part ? partProgress?.watched : progress?.watched}
            total={part ? partProgress?.total : progress?.total}
          />
          <MovieGrid showTitles variant="five" items={shown.map(filmItem)} />
        </section>
      )}
    </>
  );
}

function PartHeader({ label, name, films, seen, today, watched, total }: {
  label: string;
  name: string;
  films: FranchiseFilm[];
  seen: Set<number>;
  today: string;
  watched: number | undefined;
  total: number | undefined;
}) {
  const counted = films.filter((f) => !f.unofficial && !isUpcoming(f, today));
  const years = films.map((f) => f.releaseYear).filter((y): y is number => y !== null);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 mb-6 border-b border-foreground/10">
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.16em] text-brand-slate/70">{label}</p>
        <h2 className="font-serif text-2xl font-semibold leading-tight">{name}</h2>
        <p className="mt-0.5 text-sm text-brand-slate">
          {years.length > 0 && <>{years[0] === years.at(-1) ? years[0] : `${years[0]}–${years.at(-1)}`} · </>}
          {films.length} {films.length === 1 ? "filme" : "filmes"}
        </p>
      </div>

      {watched !== undefined && total !== undefined && total > 0 && (
        <div className="sm:w-60">
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="text-foreground/80">{watched >= total ? `Você viu todos os ${total}` : `Você viu ${watched} de ${total}`}</span>
            <span className="text-brand-slate tabular-nums">{Math.floor((watched / total) * 100)}%</span>
          </div>
          <div className="mt-2 flex gap-1">
            {counted.map((film) => (
              <span key={film.tmdbId} title={film.title} className={`h-1.5 flex-1 rounded-full ${seen.has(film.tmdbId) ? "bg-brand-emerald" : "bg-foreground/15"}`} />
            ))}
          </div>
        </div>
      )}
    </div>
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
