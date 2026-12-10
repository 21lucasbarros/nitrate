"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRightIcon, MagnifyingGlassIcon, PencilSimpleIcon, StarIcon, TagIcon } from "@phosphor-icons/react";
import Header from "@/app/components/header";
import { openHeaderSearch } from "@/app/components/header-search";
import { MovieGrid, type MovieGridItem } from "@/app/components/movie-grid";
import { Poster } from "@/app/components/ui/poster";
import { PersonPhoto } from "@/app/components/ui/person-photo";
import { SectionHeading } from "@/app/components/ui/section-heading";
import { UserList } from "@/app/components/user-list";
import { useFetch } from "@/lib/hooks/use-fetch";
import { useIsApple } from "@/lib/hooks/use-is-apple";
import { searchAll } from "@/lib/services/search-service";
import { searchUsers } from "@/lib/services/user-service";
import type { UserSummary } from "@/lib/types/user";
import { franchiseMeta, type FranchiseSummary } from "@/types/franchise";
import type { MovieSearchResult } from "@/types/movie";
import type { SeriesSearchResult } from "@/types/series";
import { departmentLabel, type PersonSummary } from "@/types/person";
import { genreCounts, type GenreSearchResult, type SearchGroup, type SearchRelation, type SearchType } from "@/types/search";
import { franchiseHref } from "@/utils/franchise-link";
import { genreHref } from "@/utils/genre-link";
import { movieHref } from "@/utils/movie-link";
import { seriesHref } from "@/utils/series-link";
import { personHref } from "@/utils/person-link";

// a busca completa: a busca global (franquias, filmes, séries, pessoas e gêneros, já agrupados e na ordem de
// relevância do backend) e os perfis. O campo é o do header (o Enter de lá traz para cá com ?q=); a busca de
// /movies e /series procura só no próprio catálogo

const MIN_QUERY = 2;
// em "Tudo", uma fileira de cada; as abas mostram tudo
const ROW = { titles: 8, people: 6, users: 3 };

type Tab = "tudo" | "franquias" | "filmes" | "series" | "pessoas" | "generos" | "perfis";

export default function SearchPage() {
  // useSearchParams precisa de Suspense para o build estático do Next
  return (
    <Suspense>
      <SearchFromUrl />
    </Suspense>
  );
}

/** a key recria a página (e volta para a aba Tudo) quando chega uma busca nova */
function SearchFromUrl() {
  const q = (useSearchParams().get("q") ?? "").trim();
  return <Search key={q} query={q} />;
}

type ResultsByType = { [G in SearchGroup as G["type"]]: G["results"] };

/** os itens de um tipo, em ordem de relevância (vazio se o tipo não veio) */
function resultsOf<T extends SearchType>(groups: SearchGroup[], type: T): ResultsByType[T] {
  return (groups.find((g) => g.type === type)?.results ?? []) as ResultsByType[T];
}

function Search({ query }: { query: string }) {
  const [tab, setTab] = useState<Tab>("tudo");
  const searchKey = query.length >= MIN_QUERY ? query : null;
  const results = useFetch(searchKey, searchAll);
  const users = useFetch(searchKey, searchUsers);

  // chegou sem nada buscado (ex.: link direto): abre o campo do header
  useEffect(() => {
    if (!searchKey) openHeaderSearch();
  }, [searchKey]);

  const loading = (results.loading && !results.data) || (users.loading && !users.data);
  const groups = results.data?.groups ?? [];
  const movieList = resultsOf(groups, "MOVIE").map((h) => h.item);
  const seriesList = resultsOf(groups, "SERIES").map((h) => h.item);
  const peopleList = resultsOf(groups, "PERSON").map((h) => h.item);
  const franchiseList = resultsOf(groups, "FRANCHISE").map((h) => h.item);
  const genreList = resultsOf(groups, "GENRE").map((h) => h.item);
  const userList = users.data ?? [];
  const total = groups.reduce((n, g) => n + g.results.length, 0) + userList.length;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      <main className="pt-28 sm:pt-32 pb-24 px-6 md:px-12 xl:px-24 max-w-[1400px] mx-auto">
        {!searchKey ? (
          <StartState />
        ) : (
          <>
            <div className="mb-10">
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">Busca</span>
              <h1 className="mt-2 text-4xl sm:text-5xl font-medium tracking-tight break-words">
                <span className="text-brand-slate/50">“</span>
                {query}
                <span className="text-brand-slate/50">”</span>
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-brand-slate">
                <span>
                  {loading
                    ? "Buscando…"
                    : total > 0
                      ? summary([
                          [franchiseList.length, "franquia", "franquias"],
                          [movieList.length, "filme", "filmes"],
                          [seriesList.length, "série", "séries"],
                          [peopleList.length, "pessoa", "pessoas"],
                          [genreList.length, "gênero", "gêneros"],
                          [userList.length, "perfil", "perfis"],
                        ])
                      : null}
                </span>
                {!loading && total > 0 && (
                  <button
                    type="button"
                    onClick={() => openHeaderSearch(query)}
                    className="inline-flex items-center gap-1.5 text-brand-slate hover:text-foreground transition-colors"
                  >
                    <PencilSimpleIcon size={14} /> Editar busca
                  </button>
                )}
              </div>
            </div>

            {loading && total === 0 ? (
              <ResultsSkeleton />
            ) : total === 0 ? (
              <NothingFound query={query} failed={results.error !== undefined} />
            ) : (
              <>
                <Tabs
                  active={tab}
                  onChange={setTab}
                  counts={{
                    franquias: franchiseList.length,
                    filmes: movieList.length,
                    series: seriesList.length,
                    pessoas: peopleList.length,
                    generos: genreList.length,
                    perfis: userList.length,
                  }}
                />
                {tab === "tudo" && <AllResults groups={groups} users={userList} onShowAll={setTab} />}
                {tab === "franquias" && <FranchiseList franchises={franchiseList} />}
                {tab === "filmes" && <MovieGrid showTitles items={movieList.map(movieItem)} />}
                {tab === "series" && <MovieGrid showTitles items={seriesList.map(seriesItem)} />}
                {tab === "pessoas" && <PeopleGrid people={peopleList} />}
                {tab === "generos" && <GenreList genres={genreList} />}
                {tab === "perfis" && <UserList users={userList} />}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/** "4 filmes · 1 série · 2 pessoas", sem os tipos que não vieram */
function summary(parts: [number, string, string][]) {
  return parts
    .filter(([n]) => n > 0)
    .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`)
    .join(" · ");
}

const TAB_LABELS: Record<Exclude<Tab, "tudo">, string> = {
  franquias: "Franquias",
  filmes: "Filmes",
  series: "Séries",
  pessoas: "Pessoas",
  generos: "Gêneros",
  perfis: "Perfis",
};

function Tabs({ active, onChange, counts }: {
  active: Tab;
  onChange: (tab: Tab) => void;
  counts: Record<Exclude<Tab, "tudo">, number>;
}) {
  // só os tipos que trouxeram alguma coisa; com um tipo só, as abas não ajudam
  const tabs = (Object.keys(TAB_LABELS) as Exclude<Tab, "tudo">[]).filter((t) => counts[t] > 0);
  if (tabs.length < 2) return null;
  const tab = (id: Tab, label: string, count?: number) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={active === id}
      onClick={() => onChange(id)}
      className={`shrink-0 pb-4 text-sm font-medium border-b-2 transition-colors ${active === id ? "border-brand-orange text-foreground" : "border-transparent text-brand-slate hover:text-foreground"}`}
    >
      {label}
      {count !== undefined && <span className="ml-1.5 text-xs font-normal text-brand-slate/60 tabular-nums">{count}</span>}
    </button>
  );
  return (
    <div className="mb-10 border-b border-foreground/10">
      <div role="tablist" aria-label="Tipo de resultado" className="flex gap-6 -mb-px overflow-x-auto">
        {tab("tudo", "Tudo")}
        {tabs.map((t) => tab(t, TAB_LABELS[t], counts[t]))}
      </div>
    </div>
  );
}

type Best =
  | { kind: "franchise"; item: FranchiseSummary }
  | { kind: "movie"; item: MovieSearchResult }
  | { kind: "series"; item: SeriesSearchResult }
  | { kind: "person"; item: PersonSummary }
  | { kind: "genre"; item: GenreSearchResult };

/** o melhor resultado é o primeiro do primeiro grupo: o backend já ordena grupos e itens pela relevância */
function bestOf(groups: SearchGroup[]): Best | null {
  const group = groups[0];
  if (!group || group.results.length === 0) return null;
  switch (group.type) {
    case "FRANCHISE":
      return { kind: "franchise", item: group.results[0].item };
    case "MOVIE":
      return { kind: "movie", item: group.results[0].item };
    case "SERIES":
      return { kind: "series", item: group.results[0].item };
    case "PERSON":
      return { kind: "person", item: group.results[0].item };
    case "GENRE":
      return { kind: "genre", item: group.results[0].item };
  }
}

/**
 * os resultados de um grupo em fileiras: os que bateram pelo nome numa, e os que vieram pela mesma relação
 * ("Direção de Martin Scorsese", "Da franquia Star Wars") em outra; as fileiras na ordem da relevância
 */
function rowsByRelation<T>(results: { relevance: number; related: SearchRelation | null; item: T }[]) {
  const rows = new Map<string, { relation: SearchRelation | null; items: T[] }>();
  for (const { related, item } of results) {
    const key = related ? `${related.kind}:${related.name}` : "";
    const row = rows.get(key) ?? { relation: related, items: [] };
    row.items.push(item);
    rows.set(key, row);
  }
  return [...rows.values()];
}

/** o título da fileira dos relacionados e o link para quem os trouxe, se ele está nos resultados */
function relationHeading(relation: SearchRelation, type: "MOVIE" | "SERIES", groups: SearchGroup[]) {
  const what = type === "MOVIE" ? "Filmes" : "Séries";
  if (relation.kind === "FRANCHISE") {
    const franchise = resultsOf(groups, "FRANCHISE").find((h) => h.item.name === relation.name)?.item;
    return { title: `${what} da franquia ${relation.name}`, href: franchise && franchiseHref(franchise), linkLabel: "Ver a franquia" };
  }
  const person = resultsOf(groups, "PERSON").find((h) => h.item.name === relation.name)?.item;
  const title = relation.kind === "DIRECTOR" ? `Dirigidos por ${relation.name}` : `${what} com ${relation.name}`;
  return { title, href: person && personHref(person), linkLabel: "Ver a filmografia" };
}

function AllResults({ groups, users, onShowAll }: {
  groups: SearchGroup[];
  users: UserSummary[];
  onShowAll: (tab: Tab) => void;
}) {
  const best = bestOf(groups);
  const isBest = (item: unknown) => best !== null && best.item === item;

  const showAll = (tab: Tab, shown: number, total: number) =>
    total > shown ? (
      <button type="button" onClick={() => onShowAll(tab)} className="whitespace-nowrap text-sm text-brand-slate hover:text-foreground transition-colors">
        Ver todos
      </button>
    ) : undefined;

  /** filmes ou séries: uma fileira para os que bateram pelo nome e uma para cada relação */
  function titleRows<T>(
    results: { relevance: number; related: SearchRelation | null; item: T }[],
    toItem: (item: T) => MovieGridItem,
    { type, tab, title }: { type: "MOVIE" | "SERIES"; tab: Tab; title: string },
  ) {
    return rowsByRelation(results).map(({ relation, items }) => {
      const heading = relation ? relationHeading(relation, type, groups) : null;
      return (
        <section key={`${tab}-${heading?.title ?? title}`} className="mb-14">
          <SectionHeading
            title={heading?.title ?? title}
            href={heading?.href}
            linkLabel={heading?.linkLabel}
            action={heading ? undefined : showAll(tab, ROW.titles, items.length)}
          />
          <MovieGrid showTitles items={items.slice(0, ROW.titles).map(toItem)} />
        </section>
      );
    });
  }

  // cada grupo na ordem do backend; o destaque não se repete embaixo
  const sections = groups.map((group) => {
    switch (group.type) {
      case "FRANCHISE": {
        const franchises = group.results.map((h) => h.item).filter((f) => !isBest(f));
        return franchises.length > 0 && (
          <section key="franquias" className="mb-14">
            <SectionHeading title={best?.kind === "franchise" ? "Outras franquias" : "Franquias"} />
            <FranchiseList franchises={franchises} />
          </section>
        );
      }
      case "MOVIE":
        return titleRows(group.results.filter((h) => !isBest(h.item)), movieItem, {
          type: "MOVIE", tab: "filmes", title: best?.kind === "movie" ? "Outros filmes" : "Filmes",
        });
      case "SERIES":
        return titleRows(group.results.filter((h) => !isBest(h.item)), seriesItem, {
          type: "SERIES", tab: "series", title: best?.kind === "series" ? "Outras séries" : "Séries",
        });
      case "PERSON": {
        const people = group.results.map((h) => h.item).filter((p) => !isBest(p));
        return people.length > 0 && (
          <section key="pessoas" className="mb-14">
            <SectionHeading title="Elenco e direção" action={showAll("pessoas", ROW.people, people.length)} />
            <PeopleGrid people={people.slice(0, ROW.people)} />
          </section>
        );
      }
      case "GENRE": {
        const genres = group.results.map((h) => h.item).filter((g) => !isBest(g));
        return genres.length > 0 && (
          <section key="generos" className="mb-14">
            <SectionHeading title={best?.kind === "genre" ? "Outros gêneros" : "Gêneros"} />
            <GenreList genres={genres} />
          </section>
        );
      }
    }
  });

  return (
    <>
      {best && <BestResult best={best} />}

      {sections}

      {users.length > 0 && (
        <section className="mb-14">
          <SectionHeading title="Perfis no Nitrate" action={showAll("perfis", ROW.users, users.length)} />
          <UserList users={users.slice(0, ROW.users)} />
        </section>
      )}
    </>
  );
}

/** o card do melhor resultado: pôster (ou foto), o que é, nota, sinopse e o botão para abrir */
function BestResult({ best }: { best: Best }) {
  if (best.kind === "franchise") return <BestFranchise franchise={best.item} />;
  if (best.kind === "genre") return <BestGenre genre={best.item} />;
  if (best.kind === "person") {
    const person = best.item;
    return (
      <section className="mb-14">
        <SectionHeading title="Melhor resultado" />
        <Link
          href={personHref(person)}
          className="group flex items-center gap-5 sm:gap-6 p-5 sm:p-6 rounded-lg bg-surface ring-1 ring-foreground/[0.06] hover:ring-foreground/15 transition-colors"
        >
          <PersonPhoto name={person.name} profilePath={person.profilePath} sizes="128px" className="w-24 sm:w-32 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.14em] text-brand-slate/70">{departmentLabel(person.department) ?? "Pessoa"}</p>
            <p className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold leading-tight group-hover:text-brand-orange transition-colors">
              {person.name}
            </p>
            {person.knownFor.length > 0 && (
              <p className="mt-2 text-sm text-brand-slate line-clamp-2">Conhecido por {person.knownFor.join(", ")}</p>
            )}
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
              Ver a página <ArrowRightIcon size={14} weight="bold" className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </Link>
      </section>
    );
  }

  const isSeries = best.kind === "series";
  const title = isSeries ? best.item.name : best.item.title;
  const year = isSeries ? best.item.firstAirYear : best.item.releaseYear;
  const href = isSeries ? seriesHref(best.item) : movieHref(best.item);
  const { rating, overview, posterPath, alsoKnownAs } = best.item;

  return (
    <section className="mb-14">
      <SectionHeading title="Melhor resultado" />
      <div className="flex gap-5 sm:gap-8 p-5 sm:p-6 rounded-lg bg-surface ring-1 ring-foreground/[0.06]">
        <Link href={href} className="group w-28 sm:w-40 shrink-0">
          <Poster title={title} posterPath={posterPath} size="w342" sizes="160px" className="shadow-[0_12px_40px_rgba(0,0,0,0.5)]" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col py-1">
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-brand-slate">
            <span className="uppercase tracking-[0.14em] text-brand-slate/70">{isSeries ? "Série" : "Filme"}</span>
            {year && (
              <>
                <span aria-hidden="true" className="text-brand-slate/40">·</span>
                <span className="tabular-nums">{year}</span>
              </>
            )}
            {rating ? (
              <>
                <span aria-hidden="true" className="text-brand-slate/40">·</span>
                <span className="inline-flex items-center gap-1 text-foreground tabular-nums">
                  <StarIcon size={12} weight="fill" className="text-brand-orange" /> {rating.toFixed(1)}
                </span>
              </>
            ) : null}
          </p>
          <Link href={href} className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold leading-tight hover:text-brand-orange transition-colors line-clamp-2">
            {title}
          </Link>
          {alsoKnownAs && <p className="mt-1 text-sm text-brand-slate truncate">{alsoKnownAs}</p>}
          {overview && <p className="mt-3 text-sm leading-relaxed text-brand-slate line-clamp-2 sm:line-clamp-3 max-w-3xl">{overview}</p>}
          <Link
            href={href}
            className="group mt-auto pt-5 self-start inline-flex items-center gap-2"
          >
            <span className="inline-flex items-center gap-2 h-9 px-4 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold group-hover:bg-brand-btn/90 transition-colors">
              {isSeries ? "Ver a série" : "Ver o filme"}
              <ArrowRightIcon size={14} weight="bold" className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function movieItem(result: MovieSearchResult): MovieGridItem {
  return {
    movie: { id: result.id ?? `tmdb-${result.tmdbId}`, title: result.title, posterPath: result.posterPath, releaseYear: result.releaseYear },
    href: movieHref(result),
    // achado por outro nome (o original, em outra língua): diz qual
    subtitle: result.alsoKnownAs,
  };
}

function seriesItem(s: SeriesSearchResult): MovieGridItem {
  return {
    movie: { id: s.id ?? `tmdb-${s.tmdbId}`, title: s.name, posterPath: s.posterPath, releaseYear: s.firstAirYear },
    href: seriesHref(s),
    subtitle: s.alsoKnownAs,
  };
}

function PeopleGrid({ people }: { people: PersonSummary[] }) {
  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-5 gap-y-8">
      {people.map((person) => (
        <li key={person.tmdbId}>
          <Link href={personHref(person)} className="group flex flex-col items-center text-center">
            <PersonPhoto
              name={person.name}
              profilePath={person.profilePath}
              sizes="120px"
              className="w-24 sm:w-28 group-hover:ring-brand-orange/50 transition-all"
            />
            <span className="mt-3 font-medium leading-tight group-hover:text-brand-orange transition-colors">{person.name}</span>
            <span className="mt-1 text-xs uppercase tracking-[0.12em] text-brand-slate/50">{departmentLabel(person.department)}</span>
            {person.knownFor.length > 0 && (
              <span className="mt-1.5 text-xs text-brand-slate/60 line-clamp-2">{person.knownFor.join(" · ")}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** enquanto as buscas não voltam: o lugar do destaque e de uma fileira de pôsteres */
function ResultsSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="mb-10 flex gap-6 border-b border-foreground/10 pb-4">
        {[40, 56, 48].map((w) => <span key={w} className="h-4 rounded bg-surface" style={{ width: w }} />)}
      </div>
      <div className="mb-14 flex gap-5 sm:gap-8 p-5 sm:p-6 rounded-lg bg-surface/60">
        <span className="w-28 sm:w-40 aspect-2/3 shrink-0 rounded-md bg-surface" />
        <span className="flex flex-1 flex-col gap-3 py-1">
          <span className="h-3 w-32 rounded bg-surface" />
          <span className="h-7 w-2/3 rounded bg-surface" />
          <span className="h-3 w-full max-w-xl rounded bg-surface" />
          <span className="h-3 w-5/6 max-w-lg rounded bg-surface" />
        </span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-x-3 gap-y-5 sm:gap-x-4">
        {Array.from({ length: 8 }, (_, i) => <span key={i} className="aspect-2/3 rounded-md bg-surface" />)}
      </div>
    </div>
  );
}

function NothingFound({ query, failed }: { query: string; failed: boolean }) {
  return (
    <div className="flex flex-col items-center text-center py-16 rounded-lg border border-dashed border-foreground/10">
      <MagnifyingGlassIcon size={40} weight="light" className="text-brand-slate/50" />
      <p className="mt-4 text-lg font-medium">
        {failed ? "Não foi possível buscar agora" : `Nada encontrado para “${query}”`}
      </p>
      <p className="mt-2 max-w-sm text-sm text-brand-slate">
        {failed
          ? "Tente novamente em instantes."
          : "Confira a grafia ou tente o título original, o nome de alguém do elenco, uma franquia, um gênero ou um @ do Nitrate."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => openHeaderSearch(query)}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:bg-brand-btn/90 transition-colors"
        >
          <PencilSimpleIcon size={14} weight="bold" /> Tentar outra busca
        </button>
        <Link href="/movies" className="inline-flex items-center h-9 px-4 rounded-md text-sm text-brand-slate ring-1 ring-foreground/10 hover:text-foreground hover:ring-foreground/20 transition-colors">
          Ver o catálogo
        </Link>
      </div>
    </div>
  );
}

/** sem nada buscado: aponta para o campo do header (que já abre sozinho) */
function StartState() {
  const isApple = useIsApple();
  return (
    <div className="flex flex-col items-center text-center pt-10 sm:pt-16">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface ring-1 ring-foreground/10 text-brand-slate">
        <MagnifyingGlassIcon size={28} />
      </span>
      <h1 className="mt-6 text-3xl sm:text-4xl font-medium tracking-tight">O que você quer encontrar?</h1>
      <p className="mt-3 max-w-md text-brand-slate">
        Filmes, séries, franquias, gêneros, gente do elenco e da direção ou perfis do Nitrate, tudo pela busca do topo.
      </p>
      <button
        type="button"
        onClick={() => openHeaderSearch()}
        className="mt-8 inline-flex items-center gap-2 h-10 px-5 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:bg-brand-btn/90 transition-colors"
      >
        <MagnifyingGlassIcon size={16} weight="bold" /> Começar a buscar
      </button>
      {isApple !== null && (
        <p className="mt-4 hidden lg:block text-xs text-brand-slate/60">
          ou aperte{" "}
          <kbd className="font-sans text-[11px] px-1.5 py-0.5 rounded bg-foreground/5 ring-1 ring-foreground/10 text-brand-slate/80">
            {isApple ? "⌘K" : "Ctrl K"}
          </kbd>{" "}
          em qualquer página
        </p>
      )}
    </div>
  );
}

/** o card da franquia como melhor resultado: pôster da coleção, quantos filmes e de quando a quando */
function BestFranchise({ franchise }: { franchise: FranchiseSummary }) {
  const href = franchiseHref(franchise);
  return (
    <section className="mb-14">
      <SectionHeading title="Melhor resultado" />
      <div className="flex gap-5 sm:gap-8 p-5 sm:p-6 rounded-lg bg-surface ring-1 ring-foreground/[0.06]">
        <Link href={href} className="group w-28 sm:w-40 shrink-0">
          <Poster title={franchise.name} posterPath={franchise.posterPath} size="w342" sizes="160px" className="shadow-[0_12px_40px_rgba(0,0,0,0.5)]" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col py-1">
          <p className="text-xs uppercase tracking-[0.14em] text-brand-slate/70">{franchiseMeta(franchise, "Franquia")}</p>
          <Link href={href} className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold leading-tight hover:text-brand-orange transition-colors line-clamp-2">
            {franchise.name}
          </Link>
          <Link
            href={href}
            className="group mt-auto self-start inline-flex items-center gap-1.5 h-10 px-4 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:brightness-110 transition"
          >
            Ver a franquia <ArrowRightIcon size={14} weight="bold" className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** o gênero como melhor resultado: quantos títulos do Nitrate o têm e os catálogos filtrados por ele */
function BestGenre({ genre }: { genre: GenreSearchResult }) {
  return (
    <section className="mb-14">
      <SectionHeading title="Melhor resultado" />
      <div className="flex items-center gap-5 sm:gap-6 p-5 sm:p-6 rounded-lg bg-surface ring-1 ring-foreground/[0.06]">
        <span className="flex size-20 sm:size-24 shrink-0 items-center justify-center rounded-full bg-brand-orange/10 text-brand-orange ring-1 ring-brand-orange/20">
          <TagIcon size={36} weight="light" />
        </span>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.14em] text-brand-slate/70">
            {["Gênero", genreCounts(genre)].filter(Boolean).join(" · ")}
          </p>
          <Link href={genreHref(genre)} className="mt-1.5 block font-serif text-2xl sm:text-3xl font-semibold leading-tight hover:text-brand-orange transition-colors">
            {genre.name}
          </Link>
          <div className="mt-4 flex flex-wrap gap-3">
            {genre.movies > 0 && (
              <Link
                href={genreHref(genre, "movies")}
                className="group inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:brightness-110 transition"
              >
                Ver os filmes <ArrowRightIcon size={14} weight="bold" className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            )}
            {genre.series > 0 && (
              <Link
                href={genreHref(genre, "series")}
                className="inline-flex items-center h-9 px-4 rounded-md text-sm text-brand-slate ring-1 ring-foreground/10 hover:text-foreground hover:ring-foreground/20 transition-colors"
              >
                Ver as séries
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function FranchiseList({ franchises }: { franchises: FranchiseSummary[] }) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {franchises.map((franchise) => (
        <li key={franchise.slug}>
          <Link
            href={franchiseHref(franchise)}
            className="group flex items-center gap-4 p-3 rounded-lg bg-surface ring-1 ring-foreground/[0.06] hover:ring-foreground/15 transition-colors"
          >
            <div className="w-12 shrink-0">
              <Poster title={franchise.name} posterPath={franchise.posterPath} size="w185" sizes="48px" />
            </div>
            <span className="min-w-0">
              <span className="block font-medium truncate group-hover:text-brand-orange transition-colors">{franchise.name}</span>
              <span className="block mt-0.5 text-xs text-brand-slate">{franchiseMeta(franchise)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function GenreList({ genres }: { genres: GenreSearchResult[] }) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {genres.map((genre) => (
        <li key={genre.name}>
          <Link
            href={genreHref(genre)}
            className="group flex items-center gap-4 p-3 rounded-lg bg-surface ring-1 ring-foreground/[0.06] hover:ring-foreground/15 transition-colors"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-orange/10 text-brand-orange ring-1 ring-brand-orange/20">
              <TagIcon size={20} />
            </span>
            <span className="min-w-0">
              <span className="block font-medium truncate group-hover:text-brand-orange transition-colors">{genre.name}</span>
              <span className="block mt-0.5 text-xs text-brand-slate">{genreCounts(genre)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
