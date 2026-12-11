"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  BookmarkSimpleIcon,
  CheckIcon,
  CircleNotchIcon,
  PlusIcon,
  StarIcon,
  XIcon,
} from "@phosphor-icons/react";
import { getDiscoverMovies, getMovieByTmdbId } from "@/lib/services/movie-service";
import { addToWatchlist } from "@/lib/services/watchlist-service";
import { dismissRecommendation } from "@/lib/services/user-service";
import type { WatchlistItem } from "@/lib/types/review";
import { DISCOVERY_TABS, type DiscoveryItem, type DiscoveryTab } from "@/types/discovery";
import { movieHref } from "@/utils/movie-link";
import { backdropUrl } from "@/utils/poster";
import { FilmPoster, POSTER_LINK } from "./movie-grid";
import { Poster } from "./ui/poster";
import { SectionHeading } from "./ui/section-heading";
import { hasRottenTomatoes, RottenTomatoesScores } from "./rotten-tomatoes";

interface DiscoverSectionProps {
  /** recarrega quando muda a conta ou o número de filmes vistos */
  userKey: string;
  /** IDs locais já exibidos em "Recomendado para você", filtrados localmente sem atrasar o fetch */
  excludeIds: number[];
  /** filmes já na watchlist do usuário (para mostrar estado salvo imediatamente) */
  watchlistIds: Set<number>;
  /** notifica a home quando um filme é adicionado à watchlist direto da descoberta */
  onAddedToWatchlist?: (item: WatchlistItem) => void;
  /** fileiras de 6 pôsteres abaixo do destaque */
  rows?: number;
}

const PER_ROW = 6;
const CACHE_TTL_MS = 5 * 60 * 1000;

/** a leva de um recorte: duas páginas do backend juntas, já na ordem em que a vitrine mostra */
interface Discovery {
  items: DiscoveryItem[];
  totalAvailable: number;
}

interface CacheEntry {
  data: Discovery;
  expiresAt: number;
}

// cache em memória no cliente: trocar de aba e voltar para a home responde instantaneamente
const discoverCache = new Map<string, CacheEntry>();

// o que cada recorte já mostrou nesta visita: Curadoria, Em alta e Aclamados vêm do backend quase iguais,
// então um recorte aberto depois deixa para o fim o que outro já mostrou
const shownByTab = new Map<DiscoveryTab, Set<number>>();

function readCache(key: string): Discovery | null {
  const entry = discoverCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    discoverCache.delete(key);
    return null;
  }
  return entry.data;
}

// cada página do backend tem 1 destaque + 9 a 10 filmes, e as páginas se repetem bastante entre si.
// A Curadoria (aberta primeiro) busca 2; os outros recortes, 4, para sobrar o suficiente depois de tirar
// o que a Curadoria já mostrou. "Renovar" pula para as páginas seguintes
const PAGES_PER_LOAD: Record<DiscoveryTab, number> = { all: 2, trending: 4, acclaimed: 4, world: 4, gems: 4 };

async function loadDiscovery(tab: DiscoveryTab, seed: number): Promise<Discovery> {
  const count = PAGES_PER_LOAD[tab];
  const pages = await Promise.allSettled(
    Array.from({ length: count }, (_, i) => getDiscoverMovies({ tab, seed: seed * count + i })),
  );
  const ok = pages.flatMap((p) => (p.status === "fulfilled" ? [p.value] : []));
  if (ok.length === 0) throw (pages[0] as PromiseRejectedResult).reason;

  const seen = new Set<number>();
  const items: DiscoveryItem[] = [];
  for (const page of ok) {
    for (const item of [...(page.featured ? [page.featured] : []), ...page.items]) {
      if (seen.has(item.tmdbId)) continue;
      seen.add(item.tmdbId);
      items.push(item);
    }
  }
  return { items: arrange(tab, items), totalAvailable: Math.max(...ok.map((p) => p.totalAvailable)) };
}

/** nota da crítica para ordenar Aclamados: Tomatometer, senão a do TMDB na mesma escala */
const acclaim = (item: DiscoveryItem) => item.rottenTomatoes?.critics ?? (item.tmdbRating ?? 0) * 10;

function arrange(tab: DiscoveryTab, items: DiscoveryItem[]): DiscoveryItem[] {
  const elsewhere = new Set<number>();
  for (const [other, ids] of shownByTab) if (other !== tab) ids.forEach((id) => elsewhere.add(id));
  // Aclamados vem do backend na ordem de Em alta: aqui vale a nota da crítica
  const ordered = tab === "acclaimed" ? [...items].sort((a, b) => acclaim(b) - acclaim(a)) : items;
  return [...ordered.filter((i) => !elsewhere.has(i.tmdbId)), ...ordered.filter((i) => elsewhere.has(i.tmdbId))];
}

/**
 * Seção "Descubra algo novo": vitrine editorial sempre atualizada com destaque cinematográfico,
 * recortes de curadoria (Em alta, Aclamados, Cinema mundial, Joias escondidas), ação rápida de
 * watchlist e renovação instantânea.
 */
export function DiscoverSection({
  userKey,
  excludeIds,
  watchlistIds,
  onAddedToWatchlist,
  rows = 1,
}: DiscoverSectionProps) {
  const gridLimit = rows * PER_ROW;
  const [tab, setTab] = useState<DiscoveryTab>("all");
  const [seeds, setSeeds] = useState<Record<DiscoveryTab, number>>({
    all: 0,
    trending: 0,
    acclaimed: 0,
    world: 0,
    gems: 0,
  });
  const seed = seeds[tab];
  const requestKey = `${userKey}|${tab}|${seed}`;
  const cached = readCache(requestKey);

  // guarda o último resultado recebido para manter a vitrine visível (esmaecida) enquanto troca de aba/renova
  const [result, setResult] = useState<{ key: string; data: Discovery } | null>(() =>
    cached ? { key: requestKey, data: cached } : null,
  );
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [savedTmdbIds, setSavedTmdbIds] = useState<Set<number>>(() => new Set());
  const [savingTmdbIds, setSavingTmdbIds] = useState<Set<number>>(() => new Set());
  const [dismissedTmdbIds, setDismissedTmdbIds] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    if (readCache(requestKey)) return;
    let cancelled = false;
    loadDiscovery(tab, seed)
      .then((data) => {
        if (cancelled) return;
        discoverCache.set(requestKey, { data, expiresAt: Date.now() + CACHE_TTL_MS });
        setResult({ key: requestKey, data });
        setFailedKey(null);
      })
      .catch(() => {
        if (cancelled) return;
        setFailedKey(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, tab, seed]);

  const activeData = cached ?? (result?.key === requestKey ? result.data : undefined);
  const loading = activeData === undefined && failedKey !== requestKey;
  const failed = failedKey === requestKey && activeData === undefined && result === null;
  const data = activeData ?? result?.data;

  const isSaved = (item: DiscoveryItem) =>
    savedTmdbIds.has(item.tmdbId) || (item.id !== null && watchlistIds.has(item.id));

  const handleSaveWatchlist = async (item: DiscoveryItem) => {
    if (isSaved(item) || savingTmdbIds.has(item.tmdbId)) return;
    setSavingTmdbIds((prev) => new Set(prev).add(item.tmdbId));
    try {
      const movieId = item.id ?? (await getMovieByTmdbId(item.tmdbId)).id;
      const created = await addToWatchlist(movieId);
      setSavedTmdbIds((prev) => new Set(prev).add(item.tmdbId));
      onAddedToWatchlist?.(created);
    } catch {
      // falha silenciosa: usuário pode tentar de novo pelo botão
    } finally {
      setSavingTmdbIds((prev) => {
        const next = new Set(prev);
        next.delete(item.tmdbId);
        return next;
      });
    }
  };

  const handleDismiss = (item: DiscoveryItem) => {
    setDismissedTmdbIds((prev) => new Set(prev).add(item.tmdbId));
    if (item.id !== null) {
      dismissRecommendation(item.id).catch(() => {});
    } else {
      // se ainda não existe localmente, importa em silêncio e dispensa para não voltar em futuras visitas
      getMovieByTmdbId(item.tmdbId)
        .then((movie) => dismissRecommendation(movie.id))
        .catch(() => {});
    }
  };

  const handleRefresh = () => {
    setSeeds((prev) => ({ ...prev, [tab]: prev[tab] + 1 }));
  };

  const excludedSet = new Set(excludeIds);
  // filtra localmente dispensados e os que já apareceram em "Recomendado para você" (sem atrasar o fetch!)
  // e usa a folga das duas páginas para manter 1 destaque + as fileiras cheias
  const rawList: DiscoveryItem[] = data
    ? data.items.filter(
        (item) => !dismissedTmdbIds.has(item.tmdbId) && (item.id === null || !excludedSet.has(item.id)),
      )
    : [];
  const featured = rawList[0] ?? null;
  // fileira incompleta fica feia: corta no último múltiplo de 6 (com menos de 6, mostra o que tiver)
  const gridItems = rawList.slice(1, 1 + gridLimit);
  if (gridItems.length > PER_ROW) gridItems.length -= gridItems.length % PER_ROW;
  const canRefresh = (data?.totalAvailable ?? 0) > 1 + gridLimit;

  // registra o que este recorte está mostrando, para os outros não repetirem
  const shownKey = activeData ? [featured, ...gridItems].map((item) => item?.tmdbId).join(",") : "";
  useEffect(() => {
    if (shownKey) shownByTab.set(tab, new Set(shownKey.split(",").map(Number)));
  }, [tab, shownKey]);

  return (
    <section className="mt-12" aria-label="Descubra algo novo">
      <SectionHeading
        title="Descubra algo novo"
        action={
          <span className="flex items-center gap-4 sm:gap-5">
            {canRefresh && (
              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="group inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-brand-orange hover:text-foreground disabled:opacity-50 transition-colors"
              >
                <ArrowsClockwiseIcon
                  size={15}
                  weight="bold"
                  className={loading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}
                />
                Renovar
              </button>
            )}
            <Link href="/movies" className="whitespace-nowrap text-sm text-brand-slate hover:text-foreground transition-colors">
              Explorar catálogo
            </Link>
          </span>
        }
      />

      <p className="-mt-2.5 mb-4 text-sm text-brand-slate">
        O que está movimentando o cinema agora — fora da sua lista.
      </p>

      {/* recortes editoriais: filtram a curadoria sem sair da home */}
      <div
        role="tablist"
        aria-label="Recortes de descoberta"
        className="mb-5 flex items-center gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {DISCOVERY_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`shrink-0 h-8 px-3.5 rounded-full text-xs sm:text-[13px] transition-colors ${
                active
                  ? "bg-brand-orange/15 text-brand-orange ring-1 ring-inset ring-brand-orange/35 font-medium"
                  : "bg-surface text-brand-slate hover:text-foreground hover:bg-surface-strong"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {loading && !data ? (
        <DiscoverSkeleton count={gridLimit} />
      ) : failed ? (
        <div className="rounded-md bg-surface px-5 py-6 text-sm text-brand-slate flex flex-wrap items-center justify-between gap-3">
          <p>Não foi possível carregar a curadoria agora.</p>
          <button
            type="button"
            onClick={handleRefresh}
            className="text-foreground underline underline-offset-4 decoration-foreground/30 hover:decoration-brand-orange"
          >
            Tentar novamente
          </button>
        </div>
      ) : !featured ? (
        <div className="rounded-md bg-surface px-5 py-6 text-sm text-brand-slate flex flex-wrap items-center justify-between gap-3">
          <p>Você já passou por todos os títulos deste recorte. Tente outro filtro ou explore o catálogo.</p>
          {tab !== "all" && (
            <button
              type="button"
              onClick={() => setTab("all")}
              className="text-foreground underline underline-offset-4 decoration-foreground/30 hover:decoration-brand-orange"
            >
              Voltar para Curadoria
            </button>
          )}
        </div>
      ) : (
        <div className={`transition-opacity duration-200 ${loading ? "opacity-55" : "opacity-100"}`}>
          <SpotlightCard
            item={featured}
            saved={isSaved(featured)}
            saving={savingTmdbIds.has(featured.tmdbId)}
            onSave={() => void handleSaveWatchlist(featured)}
            onDismiss={() => handleDismiss(featured)}
          />

          {gridItems.length > 0 && (
            <ul className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-x-3 gap-y-6 sm:gap-x-4">
              {gridItems.map((item) => (
                <DiscoverGridCard
                  key={item.tmdbId}
                  item={item}
                  saved={isSaved(item)}
                  saving={savingTmdbIds.has(item.tmdbId)}
                  onSave={() => void handleSaveWatchlist(item)}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** Card de destaque editorial com backdrop cinematográfico, crítica e ação direta de watchlist. */
function SpotlightCard({
  item,
  saved,
  saving,
  onSave,
  onDismiss,
}: {
  item: DiscoveryItem;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
  onDismiss: () => void;
}) {
  const href = movieHref({ id: item.id, slug: item.slug, tmdbId: item.tmdbId });
  const scene = backdropUrl(item.backdropPath, "w1280");
  const rt = item.rottenTomatoes && hasRottenTomatoes(item.rottenTomatoes) ? item.rottenTomatoes : null;
  const metaParts = [
    item.director ? `de ${item.director}` : null,
    item.originLabel && !item.reason.toLowerCase().includes(item.originLabel.toLowerCase()) ? item.originLabel : null,
    item.genres.length > 0 ? item.genres.slice(0, 3).join(" · ") : null,
  ].filter(Boolean);

  return (
    <article className="relative overflow-hidden rounded-lg bg-surface ring-1 ring-inset ring-white/[0.06]">
      {scene && (
        <>
          <Image
            src={scene}
            alt=""
            fill
            sizes="(min-width: 1100px) 1050px, 100vw"
            className="pointer-events-none object-cover object-center opacity-28 sm:opacity-32"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-r from-surface via-surface/92 to-surface/35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-t from-surface via-transparent to-surface/40"
          />
        </>
      )}

      <button
        type="button"
        onClick={onDismiss}
        title="Não tenho interesse"
        aria-label={`Não tenho interesse em ${item.title}`}
        className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-black/45 backdrop-blur-sm text-brand-slate hover:text-foreground hover:bg-black/70 transition-colors"
      >
        <XIcon size={14} weight="bold" />
      </button>

      <div className="relative flex flex-col sm:flex-row gap-4 sm:gap-6 p-4 sm:p-6">
        <Link href={href} className={`${POSTER_LINK} w-24 sm:w-[132px] shrink-0 self-start`}>
          <Poster
            title={item.title}
            posterPath={item.posterPath}
            size="w342"
            sizes="(max-width: 640px) 96px, 132px"
            className="shadow-[0_12px_36px_rgba(0,0,0,0.55)]"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col pr-6">
          <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-brand-orange">
            {item.reason}
          </span>

          <h3 className="mt-1 font-serif text-xl sm:text-2xl font-semibold leading-tight tracking-tight">
            <Link href={href} className="hover:text-brand-orange transition-colors">
              {item.title}
            </Link>
            {item.releaseYear && (
              <span className="ml-2 font-sans text-sm sm:text-base font-normal tabular-nums text-foreground/45">
                {item.releaseYear}
              </span>
            )}
          </h3>

          {metaParts.length > 0 && (
            <p className="mt-1.5 text-xs text-brand-slate truncate">{metaParts.join(" · ")}</p>
          )}

          {(item.tmdbRating || item.nitrateRating || rt) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              {item.tmdbRating ? (
                <span className="inline-flex items-center gap-1 tabular-nums text-foreground/90">
                  <StarIcon size={13} weight="fill" className="text-brand-orange" />
                  <span className="font-medium">{item.tmdbRating.toFixed(1)}</span>
                  <span className="text-brand-slate">TMDB</span>
                </span>
              ) : null}
              {item.nitrateRating ? (
                <span className="inline-flex items-center gap-1 tabular-nums text-foreground/90">
                  <StarIcon size={13} weight="fill" className="text-brand-emerald" />
                  <span className="font-medium">{item.nitrateRating.toFixed(1)}</span>
                  <span className="text-brand-slate">Nitrate</span>
                </span>
              ) : null}
              {rt && <RottenTomatoesScores rt={rt} />}
            </div>
          )}

          {item.overview && (
            <p className="mt-3 text-sm leading-relaxed text-brand-slate/90 line-clamp-2 max-w-2xl">
              {item.overview}
            </p>
          )}

          <div className="mt-4 pt-0.5 flex flex-wrap items-center gap-2.5">
            <Link
              href={href}
              className="group inline-flex items-center gap-2 h-9 px-4 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:bg-brand-btn/90 transition-colors"
            >
              Ver filme
              <ArrowRightIcon size={14} weight="bold" className="group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <button
              type="button"
              onClick={onSave}
              disabled={saved || saving}
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md text-sm font-medium transition-colors ${
                saved
                  ? "bg-brand-emerald/12 text-brand-emerald ring-1 ring-inset ring-brand-emerald/30 cursor-default"
                  : "bg-foreground/[0.06] text-foreground/90 hover:bg-foreground/[0.12] ring-1 ring-inset ring-white/[0.06]"
              }`}
            >
              {saving ? (
                <CircleNotchIcon size={15} className="animate-spin" />
              ) : saved ? (
                <CheckIcon size={15} weight="bold" />
              ) : (
                <BookmarkSimpleIcon size={15} weight="bold" />
              )}
              {saved ? "Na watchlist" : "Watchlist"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Card da grade curada: pôster com efeito de película Nitrate, micro-selo único, +Watchlist e linha contextual. */
function DiscoverGridCard({
  item,
  saved,
  saving,
  onSave,
}: {
  item: DiscoveryItem;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  const href = movieHref({ id: item.id, slug: item.slug, tmdbId: item.tmdbId });
  const primaryGenre = item.genres[0] ?? null;
  const contextText = [
    item.originLabel ?? item.reason,
    primaryGenre && !(item.originLabel ?? item.reason).toLowerCase().includes(primaryGenre.toLowerCase()) ? primaryGenre : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="min-w-0">
      <div className="relative group/card">
        <Link href={href} className={POSTER_LINK} title={item.title}>
          <FilmPoster
            movie={{ title: item.title, posterPath: item.posterPath, releaseYear: item.releaseYear }}
            sizes="(min-width: 1024px) 180px, 45vw"
            badge={item.badge}
            showTitle={false}
          />
        </Link>

        {/* botão rápido fora do Link para respeitar HTML válido e não abrir o filme junto */}
        <button
          type="button"
          onClick={onSave}
          disabled={saved || saving}
          aria-label={saved ? `${item.title} salvo na watchlist` : `Adicionar ${item.title} à watchlist`}
          title={saved ? "Na watchlist" : "Salvar na watchlist"}
          className={`absolute top-1.5 right-1.5 z-10 inline-flex items-center justify-center size-6 rounded-full backdrop-blur-sm ring-1 ring-white/15 transition-all ${
            saved
              ? "bg-black/80 text-brand-emerald opacity-100 cursor-default"
              : "bg-black/75 text-white hover:bg-brand-btn hover:text-brand-btn-text opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
          }`}
        >
          {saving ? (
            <CircleNotchIcon size={12} className="animate-spin" />
          ) : saved ? (
            <CheckIcon size={12} weight="bold" />
          ) : (
            <PlusIcon size={12} weight="bold" />
          )}
        </button>
      </div>

      <Link href={href} className="mt-2 block group/title">
        <p className="text-sm font-medium leading-snug line-clamp-1 text-foreground/95 group-hover/title:text-brand-orange transition-colors">
          {item.title}
          {item.releaseYear && (
            <span className="ml-1 font-normal tabular-nums text-foreground/40">{item.releaseYear}</span>
          )}
        </p>
        {contextText && (
          <p className="mt-0.5 text-xs text-brand-slate/80 truncate">{contextText}</p>
        )}
      </Link>
    </li>
  );
}

function DiscoverSkeleton({ count }: { count: number }) {
  return (
    <div aria-busy="true" aria-label="Carregando curadoria">
      <div className="rounded-lg bg-surface p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-6 animate-pulse">
        <div className="w-24 sm:w-[132px] shrink-0 aspect-2/3 rounded-md bg-surface-strong" />
        <div className="flex-1 space-y-3 py-1">
          <div className="h-3 w-36 rounded bg-surface-strong" />
          <div className="h-7 w-2/3 rounded bg-surface-strong" />
          <div className="h-3 w-1/2 rounded bg-surface-strong" />
          <div className="h-3 w-full max-w-xl rounded bg-surface-strong" />
          <div className="h-3 w-5/6 max-w-lg rounded bg-surface-strong" />
          <div className="pt-2 flex gap-2.5">
            <div className="h-9 w-28 rounded-md bg-surface-strong" />
            <div className="h-9 w-28 rounded-md bg-surface-strong" />
          </div>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-x-3 gap-y-6 sm:gap-x-4 animate-pulse">
        {Array.from({ length: count }, (_, i) => (
          <div key={i}>
            <div className="aspect-2/3 rounded-md bg-surface" />
            <div className="mt-2 h-3.5 w-3/4 rounded bg-surface" />
            <div className="mt-1.5 h-3 w-1/2 rounded bg-surface" />
          </div>
        ))}
      </div>
    </div>
  );
}
