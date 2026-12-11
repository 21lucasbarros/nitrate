import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { SITE_URL } from "@/lib/brand";
import { getOfficialLists, getPopularLists, getUserLists } from "@/lib/services/list-service";
import { getFranchiseCatalog } from "@/lib/services/franchise-service";
import { getCatalog } from "@/lib/services/movie-service";
import { getRecentReviews } from "@/lib/services/review-service";
import { getRecentSeriesReviews, getSeriesCatalog } from "@/lib/services/series-service";
import { getFollowers, getFollowing } from "@/lib/services/user-service";
import type { MovieList } from "@/lib/types/list";
import type { Page } from "@/lib/types/page";
import type { FranchiseCatalogItem } from "@/types/franchise";
import { franchiseHref } from "@/utils/franchise-link";
import { filmHref } from "@/utils/movie-link";
import { seriesHref } from "@/utils/series-link";

// fora do build: montar o sitemap são centenas de pedidos à API e passava do limite de 60s por
// página do next build. Ele é montado no primeiro acesso e fica em cache por um dia (ver sitemap())
export const dynamic = "force-dynamic";

const ONE_DAY = 86400;
const PAGE_SIZE = 60; // o máximo que os catálogos devolvem por página
const MAX_PAGES = 200; // trava de segurança: 12 mil filmes (e 12 mil séries)
const MAX_LIST_OWNERS = 300; // trava de segurança: perfis consultados atrás de listas públicas
const CONCURRENCY = 8; // pedidos simultâneos à API, para não derrubá-la montando o sitemap

/** Como Promise.all(items.map(fn)), mas com no máximo CONCURRENCY pedidos em andamento. */
async function mapLimited<T, R>(items: T[], fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));
  return results;
}

/** Todas as páginas de um catálogo (page começa em 0); sem a API, devolve vazio e o sitemap segue sem ele. */
async function allPages<T>(fetchPage: (page: number) => Promise<Page<T>>): Promise<T[]> {
  try {
    const first = await fetchPage(0);
    const pages = Math.min(first.totalPages, MAX_PAGES);
    const rest = await mapLimited(Array.from({ length: pages - 1 }, (_, i) => i + 1), (page) =>
      fetchPage(page).then((result) => result.items),
    );
    return [...first.items, ...rest.flat()];
  } catch {
    return [];
  }
}

/**
 * As listas públicas. A API não tem uma listagem de todas, então elas vêm das oficiais, das populares
 * e dos perfis de quem aparece na comunidade (reviews recentes, donos dessas listas e quem eles seguem
 * ou os segue). Sem sessão, a API só devolve as listas públicas; o filtro em isPublic é só por garantia.
 */
async function publicLists(): Promise<MovieList[]> {
  const ignore = <T>(promise: Promise<T[]>) => promise.catch((): T[] => []);
  const [official, popular, reviews, seriesReviews] = await Promise.all([
    ignore(getOfficialLists()),
    ignore(getPopularLists(100)),
    ignore(getRecentReviews(20)),
    ignore(getRecentSeriesReviews(20)),
  ]);

  const seeds = new Set([...official, ...popular].map((list) => list.owner.username));
  for (const review of [...reviews, ...seriesReviews]) seeds.add(review.user.username);
  const neighbors = await mapLimited([...seeds], (username) =>
    Promise.all([ignore(getFollowers(username)), ignore(getFollowing(username))]),
  );
  const owners = new Set(seeds);
  for (const user of neighbors.flat(2)) owners.add(user.username);

  const userLists = await mapLimited([...owners].slice(0, MAX_LIST_OWNERS), (username) => ignore(getUserLists(username)));

  const byId = new Map<number, MovieList>();
  for (const list of [...official, ...popular, ...userLists.flat()]) {
    // lista vazia não tem o que mostrar para a busca
    if (list.isPublic && list.slug && list.filmsCount > 0) byId.set(list.id, list);
  }
  return [...byId.values()];
}

/**
 * Remontado uma vez por dia, com os filmes, as séries e as listas que entraram no acervo. Vencido o
 * dia, o próximo acesso ainda recebe o sitemap antigo e um novo é montado em segundo plano.
 */
const cachedSitemap = unstable_cache(buildSitemap, ["sitemap"], { revalidate: ONE_DAY });

const STATIC_PAGES: MetadataRoute.Sitemap = [
  { url: SITE_URL, changeFrequency: "daily", priority: 1 },
  { url: `${SITE_URL}/movies`, changeFrequency: "daily", priority: 0.8 },
  { url: `${SITE_URL}/series`, changeFrequency: "daily", priority: 0.7 },
  { url: `${SITE_URL}/franquias`, changeFrequency: "weekly", priority: 0.7 },
  { url: `${SITE_URL}/termos`, changeFrequency: "yearly", priority: 0.2 },
  { url: `${SITE_URL}/privacidade`, changeFrequency: "yearly", priority: 0.2 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    return await cachedSitemap();
  } catch {
    // sem a API (ex.: fora do ar), o sitemap sai só com as páginas fixas, sem ficar em cache
    return STATIC_PAGES;
  }
}

async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  const [movies, series, lists, franchises] = await Promise.all([
    allPages((page) => getCatalog(page, PAGE_SIZE)),
    allPages((page) => getSeriesCatalog(page, PAGE_SIZE)),
    publicLists().catch((): MovieList[] => []),
    getFranchiseCatalog().catch((): FranchiseCatalogItem[] => []),
  ]);
  // catálogo vazio é a API fora do ar: o erro impede que um sitemap sem o acervo fique um dia em cache
  if (movies.length === 0) throw new Error("catálogo indisponível");

  const films: MetadataRoute.Sitemap = movies
    .filter((movie) => movie.slug)
    .map((movie) => ({ url: `${SITE_URL}${filmHref(movie)}`, changeFrequency: "weekly", priority: 0.6 }));

  const shows: MetadataRoute.Sitemap = series
    .filter((show) => show.slug)
    .map((show) => ({ url: `${SITE_URL}${seriesHref(show)}`, changeFrequency: "weekly", priority: 0.6 }));

  const listPages: MetadataRoute.Sitemap = lists.map((list) => ({
    url: `${SITE_URL}/u/${encodeURIComponent(list.owner.username)}/lista/${encodeURIComponent(list.slug)}`,
    lastModified: list.updatedAt,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const franchisePages: MetadataRoute.Sitemap = franchises.map((franchise) => ({
    url: `${SITE_URL}${franchiseHref(franchise)}`,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...STATIC_PAGES, ...films, ...shows, ...listPages, ...franchisePages];
}
