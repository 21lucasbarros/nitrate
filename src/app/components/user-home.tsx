"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, SparkleIcon, TelevisionSimpleIcon, UsersThreeIcon } from "@phosphor-icons/react";
import type { UserProfile } from "@/lib/types/user";
import type { MovieReview } from "@/lib/types/review";
import type { SeriesReview } from "@/types/series";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getMyFeed, getMyRecommendations, getSimilarUsers, getUserWatchlist } from "@/lib/services/user-service";
import { getRecentReviews } from "@/lib/services/review-service";
import { getMySeriesFeed, getRecentSeriesReviews, getUserSeriesWatchlist } from "@/lib/services/series-service";
import { getFriendsLists, getOfficialLists, getPopularLists, getUserLists } from "@/lib/services/list-service";
import { getMyRetrospectiveMonths } from "@/lib/services/retrospective-service";
import { cachedFetcher } from "@/lib/cache";
import { currentMonth, monthLabel, retrospectiveYear, shiftMonth } from "@/utils/format";
import { seriesHref } from "@/utils/series-link";
import type { MovieList } from "@/lib/types/list";
import type { WatchlistItem } from "@/lib/types/review";
import type { SeriesWatchlistItem } from "@/types/series";
import { MovieGrid, type MovieGridItem } from "./movie-grid";
import { DiscoverSection } from "./discover-section";
import { Recommendations } from "./recommendations";
import { WhatToWatchButton } from "./what-to-watch";
import { ActivityPoster, type ActivityEntry } from "./activity-poster";
import { ListCard } from "./list-card";
import { ReviewCard } from "./review-card";
import { SimilarUsers } from "./similar-users";
import { SectionHeading } from "./ui/section-heading";

const RECENT_LIMIT = 12;
const RECENT_POSTERS = 6;
const RECENT_TEXTS = 3;
const ONE_PER_PERSON_ABOVE = 4;
const FEED_LIMIT = 30;
// seguindo muita gente, o feed vem com poucos registros de cada pessoa: a maratona de uma não
// ocupa as 30 vagas e esconde o último registro das outras (a fileira mostra um por pessoa).
// Mais de um para "O que eles escreveram" ainda achar reviews escritas
const FEED_PER_PERSON = 3;
const fetchRecent = cachedFetcher(() => getRecentReviews(RECENT_LIMIT), 5 * 60 * 1000);
const fetchFeed = () => getMyFeed(FEED_LIMIT);
const fetchFeedPerPerson = () => getMyFeed(FEED_LIMIT, FEED_PER_PERSON);
const fetchSeriesRecent = cachedFetcher(() => getRecentSeriesReviews(RECENT_LIMIT), 5 * 60 * 1000);
const fetchSeriesFeed = () => getMySeriesFeed(FEED_LIMIT);
const fetchSeriesFeedPerPerson = () => getMySeriesFeed(FEED_LIMIT, FEED_PER_PERSON);
const fetchRetroMonths = () => getMyRetrospectiveMonths();
const fetchRecommendations = () => getMyRecommendations();
const fetchSimilar = () => getSimilarUsers();
const LISTS_PER_TAB = 3;
const fetchPopularLists = cachedFetcher(() => getPopularLists(LISTS_PER_TAB), 5 * 60 * 1000);
const fetchOfficialLists = cachedFetcher(() => getOfficialLists(), 10 * 60 * 1000);
const fetchFriendsLists = () => getFriendsLists(LISTS_PER_TAB);
// não há endpoint de listas recentes da comunidade, e as mais curtidas só contam listas com curtida:
// a aba "Do pessoal" completa com as listas públicas de quem aparece na home (atividade e gostos parecidos)
const LIST_AUTHORS = 8;
const fetchListsOf = async (usernames: string) => {
  const results = await Promise.allSettled(usernames.split(",").map((username) => getUserLists(username)));
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
};
const WATCHLIST_POSTERS = 6;
// seguindo até essa quantidade de gente, a home sugere perfis com gosto parecido
const SUGGEST_PEOPLE_UP_TO = 4;
const SIMILAR_USERS = 4;

export default function UserHome({ user }: { user: UserProfile }) {
  const firstName = user.name.split(" ")[0];
  const watchlist = useFetch(user.username, getUserWatchlist);
  const seriesWatchlist = useFetch(user.username, getUserSeriesWatchlist);
  const followsSomeone = user.followingCount > 0;
  // seguindo pouca gente, a fileira mostra tudo o que elas viram; seguindo muita, o último de cada uma
  const onePerPerson = user.followingCount > ONE_PER_PERSON_ABOVE;
  const feed = useFetch(
    followsSomeone ? `${user.username}:${user.followingCount}` : null,
    onePerPerson ? fetchFeedPerPerson : fetchFeed,
  );
  const community = useFetch(followsSomeone ? null : "recent", fetchRecent);
  const activity = followsSomeone ? feed : community;
  const seriesFeed = useFetch(
    followsSomeone ? `${user.username}:${user.followingCount}` : null,
    onePerPerson ? fetchSeriesFeedPerPerson : fetchSeriesFeed,
  );
  const seriesCommunity = useFetch(followsSomeone ? null : "recent", fetchSeriesRecent);
  const seriesActivity = followsSomeone ? seriesFeed : seriesCommunity;
  const recommendations = useFetch(`${user.username}:${user.filmsCount}`, fetchRecommendations);
  const retroMonths = useFetch(user.username, fetchRetroMonths);
  const suggestPeople = user.followingCount <= SUGGEST_PEOPLE_UP_TO;
  const similar = useFetch(suggestPeople ? user.username : null, fetchSimilar);
  const popularLists = useFetch("popular", fetchPopularLists);
  const officialLists = useFetch("official", fetchOfficialLists);
  const friendsLists = useFetch(followsSomeone ? `${user.username}:${user.followingCount}` : null, fetchFriendsLists);

  // a do mês só aparece na virada: na última semana, a do mês em andamento; na primeira semana do mês
  // seguinte, a do mês que acabou (pronta); no resto do mês, nada
  const now = new Date();
  const day = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const lastMonth = shiftMonth(currentMonth(), -1);
  const retroMonth = day <= 7 && retroMonths.data?.includes(lastMonth)
    ? lastMonth
    : day > daysInMonth - 7 && retroMonths.data?.includes(currentMonth())
      ? currentMonth()
      : null;
  // em dezembro e janeiro, a retrospectiva do ano fica o mês inteiro no lugar da do mês
  const month = now.getMonth();
  const retroYear = retrospectiveYear();
  const showYear = (month === 11 || month === 0) && !!retroMonths.data?.some((m) => m.startsWith(`${retroYear}-`));

  const watchlistIds = new Set(watchlist.data?.map((item) => item.movie.id));
  const recommendedIds = recommendations.data?.map((r) => r.movieId) ?? [];
  const recentWritten = (activity.data ?? []).filter((r) => r.text && !r.spoiler).slice(0, RECENT_TEXTS);
  const seriesReady = seriesActivity.data !== undefined || seriesActivity.error !== undefined;
  const entries = activity.data && seriesReady ? mergeActivity(activity.data, seriesActivity.data ?? []) : undefined;
  const watchlistReady = watchlist.data && (seriesWatchlist.data || seriesWatchlist.error);
  const watchlistItems = watchlistReady ? mergeWatchlist(watchlist.data ?? [], seriesWatchlist.data ?? []) : undefined;
  const watchlistCount = user.watchlistCount + (user.seriesWatchlistCount ?? 0);
  const officialIds = new Set(officialLists.data?.map((list) => list.id));

  const posters = onePerPerson
    ? latestPerPerson(entries ?? [])
    : (entries ?? []);

  const listAuthors = [...new Set([
    ...posters.map((entry) => entry.review.user.username),
    ...(similar.data ?? []).map((u) => u.username),
  ])].filter((username) => username !== user.username).slice(0, LIST_AUTHORS);
  const authorLists = useFetch(listAuthors.length > 0 ? listAuthors.join(",") : null, fetchListsOf);
  // amigos, mais curtidas e as de quem aparece na home, sem repetir, sem as suas e sem as do Nitrate;
  // as mais curtidas primeiro, depois as atualizadas por último
  const communityLists = dedupeLists([...(friendsLists.data ?? []), ...(popularLists.data ?? []), ...(authorLists.data ?? [])])
    .filter((list) => list.isPublic && !list.official && !officialIds.has(list.id) && list.owner.username !== user.username && list.filmsCount > 0)
    .sort((a, b) => b.likesCount - a.likesCount || Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, LISTS_PER_TAB);

  return (
    <main className="pt-28 sm:pt-32 pb-24 px-6 max-w-[1100px] mx-auto w-full">
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
        {greeting()}, {firstName}.
      </h1>
      <p className="mt-1.5 text-brand-slate">
        {followsSomeone ? "Veja o que seus amigos andam assistindo." : "Veja o que a comunidade anda assistindo."}
      </p>

      {showYear ? (
        <RetroBanner
          href={`/u/${user.username}/retrospectiva/${retroYear}`}
          label={`Retrospectiva ${retroYear}`}
          text="Seu ano no cinema: favoritos, filme e série do ano e o ano mês a mês"
        />
      ) : retroMonth && (
        <RetroBanner
          href={`/u/${user.username}/retrospectiva/${retroMonth}`}
          label={retroMonth === lastMonth ? "Retrospectiva pronta" : "Retrospectiva em andamento"}
          text={`Seu mês no cinema: ${monthLabel(retroMonth)}`}
        />
      )}


      <section className="mt-10">
        <SectionHeading
          title={followsSomeone ? "Seus amigos assistiram" : "Na comunidade"}
          href={followsSomeone ? "/amigos" : undefined}
          linkLabel="Ver tudo"
        />
        {!followsSomeone && !similar.data?.length && (
          <p className="-mt-1 mb-5 flex items-center gap-2 text-sm text-brand-slate">
            <UsersThreeIcon size={16} />
            Siga pessoas para ver aqui o que elas assistem. Busque perfis pelo nome na{" "}
            <Link href="/movies" className="text-foreground underline underline-offset-4 decoration-foreground/30 hover:decoration-brand-orange">
              busca
            </Link>.
          </p>
        )}
        {entries ? (
          entries.length > 0 ? (
            <ul className="grid grid-cols-3 sm:grid-cols-6 gap-x-3 gap-y-6 sm:gap-x-4">
              {posters.slice(0, RECENT_POSTERS).map((entry) => (
                <ActivityPoster key={`${entry.kind}-${entry.review.id}`} entry={entry} />
              ))}
            </ul>
          ) : (
            <p className="text-brand-slate">Quem você segue ainda não registrou nenhum filme ou série.</p>
          )
        ) : (
          <GridSkeleton />
        )}

        {/* as reviews escritas vêm logo abaixo dos pôsteres: a parte social fica toda junta */}
        {recentWritten.length > 0 && (
          <div className="mt-8">
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-brand-slate">
              {followsSomeone ? "O que eles escreveram" : "Reviews recentes"}
            </p>
            <div className="divide-y divide-foreground/10">
              {recentWritten.map((review) => (
                <ReviewCard key={review.id} review={review} excerpt />
              ))}
            </div>
          </div>
        )}
      </section>

      {suggestPeople && similar.data && similar.data.length > 0 && (
        <section className="mt-12">
          <SectionHeading title="Gostos parecidos com o seu" href="/amigos?tab=pessoas" linkLabel="Ver mais" />
          <SimilarUsers users={similar.data.slice(0, SIMILAR_USERS)} />
        </section>
      )}

      <section className="mt-12">
        <SectionHeading title="Recomendado para você" />
        <Recommendations items={recommendations.data} loading={recommendations.loading} />
      </section>

      <section className="mt-12">
        <SectionHeading
          title="Sua watchlist"
          count={watchlistCount}
          action={
            <span className="flex items-baseline gap-4 sm:gap-5">
              {watchlist.data && <WhatToWatchButton movies={watchlist.data.map((item) => item.movie)} />}
              <Link href={`/u/${user.username}?tab=watchlist`} className="whitespace-nowrap text-sm text-brand-slate hover:text-foreground transition-colors">
                Ver tudo
              </Link>
            </span>
          }
        />
        {!watchlistItems ? (
          <GridSkeleton />
        ) : watchlistItems.length > 0 ? (
          <MovieGrid variant="compact" items={watchlistItems.slice(0, WATCHLIST_POSTERS)} />
        ) : (
          <p className="text-sm text-brand-slate">
            Sua watchlist está vazia. Abra um filme ou uma série e toque em <strong className="font-medium text-foreground">Watchlist</strong> para guardar para depois.
          </p>
        )}
      </section>

      <ListsTabs
        tabs={[
          {
            id: "pessoal",
            label: "Do pessoal",
            lists: communityLists,
            showOwner: true,
            // a aba aparece mesmo vazia (depois de carregar), com o convite para criar a primeira
            empty: authorLists.data !== undefined || listAuthors.length === 0
              ? "Ninguém por aqui publicou uma lista ainda. Que tal começar a sua?"
              : undefined,
            emptyHref: `/u/${user.username}?tab=listas`,
          },
          {
            id: "nitrate",
            label: "Do Nitrate",
            lists: (officialLists.data ?? []).slice(0, LISTS_PER_TAB),
            href: (officialLists.data?.length ?? 0) > LISTS_PER_TAB ? "/u/nitrate?tab=listas" : undefined,
          },
        ]}
      />

      <DiscoverSection
        userKey={`${user.username}:${user.filmsCount}`}
        excludeIds={recommendedIds}
        watchlistIds={watchlistIds}
        rows={2}
        onAddedToWatchlist={(item) =>
          watchlist.setData((prev) => [item, ...(prev ?? []).filter((w) => w.movie.id !== item.movie.id)])
        }
      />
    </main>
  );
}

function RetroBanner({ href, label, text }: { href: string; label: string; text: string }) {
  return (
    <Link
      href={href}
      className="group mt-10 flex items-center justify-between gap-6 rounded-md bg-surface px-5 py-4 hover:bg-surface-strong transition-colors"
    >
      <span className="flex items-center gap-4">
        <SparkleIcon size={22} weight="fill" className="shrink-0 text-brand-orange" />
        <span>
          <span className="block text-[11px] font-semibold tracking-[0.15em] uppercase text-brand-orange">{label}</span>
          <span className="block mt-0.5 font-medium">{text}</span>
        </span>
      </span>
      <ArrowRightIcon size={20} weight="bold" className="shrink-0 text-brand-slate group-hover:translate-x-1 group-hover:text-foreground transition-all" />
    </Link>
  );
}

interface ListsTab {
  id: string;
  label: string;
  lists: MovieList[];
  showOwner?: boolean;
  href?: string;
  /** texto para quando a aba está vazia; sem ele, a aba vazia some */
  empty?: string;
  emptyHref?: string;
}

/** as listas do pessoal e as do Nitrate numa seção só; abas vazias não aparecem */
function ListsTabs({ tabs }: { tabs: ListsTab[] }) {
  const available = tabs.filter((t) => t.lists.length > 0 || t.empty);
  const [selected, setSelected] = useState<string | null>(null);
  if (available.length === 0) return null;
  // abre na primeira aba com listas; a vazia fica a um clique
  const current = available.find((t) => t.id === selected) ?? available.find((t) => t.lists.length > 0) ?? available[0];

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mb-5 border-b border-foreground/10">
        <div className="flex items-end gap-6">
          <h2 className="pb-2.5 text-[15px] font-medium text-foreground/90">Listas</h2>
          <div role="tablist" aria-label="Listas" className="flex items-end gap-5">
            {available.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={t.id === current.id}
                onClick={() => setSelected(t.id)}
                className={`-mb-px pb-2.5 text-sm border-b-2 transition-colors ${
                  t.id === current.id ? "border-brand-orange text-foreground" : "border-transparent text-brand-slate hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {current.href && (
          <Link href={current.href} className="pb-2.5 whitespace-nowrap text-sm text-brand-slate hover:text-foreground transition-colors">
            Ver todas
          </Link>
        )}
      </div>
      {current.lists.length === 0 ? (
        <div role="tabpanel" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-md bg-surface px-5 py-5 text-sm text-brand-slate">
          <p>{current.empty}</p>
          {current.emptyHref && (
            <Link
              href={current.emptyHref}
              className="shrink-0 self-start sm:self-center px-4 py-2 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:bg-brand-btn/90 transition-colors"
            >
              Criar uma lista
            </Link>
          )}
        </div>
      ) : (
        <ul role="tabpanel" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {current.lists.map((list) => (
            <li key={list.id}>
              <ListCard list={list} showOwner={current.showOwner} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function dedupeLists(lists: MovieList[]): MovieList[] {
  const seen = new Set<number>();
  return lists.filter((list) => !seen.has(list.id) && !!seen.add(list.id));
}

function mergeWatchlist(movies: WatchlistItem[], series: SeriesWatchlistItem[]): MovieGridItem[] {
  const items: { addedAt: string; item: MovieGridItem }[] = [
    ...movies.map((w) => ({ addedAt: w.addedAt, item: { movie: w.movie } })),
    ...series.map((w) => ({
      addedAt: w.addedAt,
      item: {
        movie: { id: `series-${w.series.id}`, title: w.series.name, posterPath: w.series.posterPath, releaseYear: w.series.firstAirYear },
        href: seriesHref(w.series),
        badge: (
          <>
            <TelevisionSimpleIcon size={11} weight="bold" className="text-brand-orange" /> Série
          </>
        ),
      },
    })),
  ];
  return items.sort((a, b) => Date.parse(b.addedAt) - Date.parse(a.addedAt)).map(({ item }) => item);
}

function mergeActivity(movies: MovieReview[], series: SeriesReview[]): ActivityEntry[] {
  return [
    ...movies.map((review): ActivityEntry => ({ kind: "movie", review })),
    ...series.map((review): ActivityEntry => ({ kind: "series", review })),
  ].sort((a, b) => Date.parse(b.review.createdAt) - Date.parse(a.review.createdAt));
}

function latestPerPerson(entries: ActivityEntry[]): ActivityEntry[] {
  const seen = new Set<string>();
  return entries.filter(({ review }) => {
    if (seen.has(review.user.username)) return false;
    seen.add(review.user.username);
    return true;
  });
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return "Boa madrugada";
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="aspect-2/3 rounded-md bg-surface animate-pulse" />
      ))}
    </div>
  );
}
