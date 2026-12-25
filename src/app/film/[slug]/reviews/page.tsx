"use client";

import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftIcon, ChatTextIcon, CircleNotchIcon, StarIcon, UsersThreeIcon } from "@phosphor-icons/react";

import Header from "@/app/components/header";
import { ReviewCard } from "@/app/components/review-card";
import { Avatar } from "@/app/components/ui/avatar";
import { Poster } from "@/app/components/ui/poster";
import { formatScore } from "@/app/components/ui/rating-meter";
import { StarRating } from "@/app/components/ui/star-rating";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getMovieBySlug, getMovieCredits, getMovieStats, type MovieStats } from "@/lib/services/movie-service";
import { getMovieReviews } from "@/lib/services/review-service";
import { getFollowing } from "@/lib/services/user-service";
import type { MovieReview } from "@/lib/types/review";
import type { Movie } from "@/types/movie";
import { sceneImage } from "@/utils/poster";
import { toRating } from "@/utils/rating";

const TABS = [
  { id: "amigos", label: "Amigos" },
  { id: "todas", label: "Todas" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function FilmReviewsPage() {
  // useSearchParams precisa de Suspense para o build estático do Next
  return (
    <div className="relative isolate min-h-screen bg-background text-foreground font-sans">
      <Header />
      <main>
        <Suspense fallback={<Loading />}>
          <FilmReviews />
        </Suspense>
      </main>
    </div>
  );
}

function FilmReviews() {
  const { slug } = useParams<{ slug: string }>();
  const { status } = useAuth();
  const movie = useFetch(slug, getMovieBySlug);

  if (movie.error instanceof ApiError && movie.error.status === 404) {
    return <Centered>Filme não encontrado.</Centered>;
  }
  // espera saber se tem login: a aba inicial (amigos ou todas) depende disso
  if (!movie.data || status === "loading") {
    return movie.error ? <Centered>Não foi possível carregar o filme.</Centered> : <Loading />;
  }
  return <ReviewsView film={movie.data} />;
}

/** A cena do filme no topo, com pôster e título por cima; embaixo, uma coluna de leitura com o avatar à esquerda de cada review. */
function ReviewsView({ film }: { film: Movie }) {
  const { status, user: me } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const reviews = useFetch(film.id, getMovieReviews);
  const credits = useFetch(film.id, getMovieCredits);
  const stats = useFetch(film.id, getMovieStats);
  const following = useFetch(status === "authenticated" ? (me?.username ?? null) : null, getFollowing);

  // sem login não há amigos: só a aba de todas
  const tabs = status === "authenticated" ? TABS : TABS.filter((t) => t.id === "todas");
  const param = searchParams.get("tab");
  const tab: TabId = tabs.some((t) => t.id === param) ? (param as TabId) : tabs[0].id;
  const selectTab = (id: TabId) => router.replace(id === tabs[0].id ? pathname : `${pathname}?tab=${id}`, { scroll: false });

  const all = reviews.data ?? [];
  const followingNames = new Set((following.data ?? []).map((user) => user.username));
  const friends = all.filter((review) => followingNames.has(review.user.username));
  const visible = tab === "amigos" ? friends : all;
  const loaded = Boolean(reviews.data) && (tab !== "amigos" || Boolean(following.data));
  const counts: Record<TabId, number | undefined> = {
    amigos: reviews.data && following.data ? friends.length : undefined,
    todas: reviews.data?.length,
  };

  const { src: backdrop, quality: backdropQuality } = sceneImage(credits.data?.backdropPath, "page");
  const filmUrl = `/film/${film.slug}`;

  return (
    <>
      <div className="relative h-[340px] sm:h-[420px]">
        {backdrop && <Image src={backdrop} alt="" fill priority sizes="100vw" quality={backdropQuality} className="object-cover object-[center_30%]" />}
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/60 to-background/20" />
        <div className="absolute inset-0 bg-linear-to-r from-background/70 via-transparent to-background/70" />

        <div className="absolute inset-x-0 bottom-0">
          <div className="max-w-[860px] mx-auto px-6 flex items-end gap-5 sm:gap-7">
            <Link href={filmUrl} className="w-20 sm:w-28 shrink-0 translate-y-6">
              <Poster title={film.title} posterPath={film.posterPath} size="w342" sizes="112px" className="shadow-2xl shadow-black/70" />
            </Link>
            <div className="min-w-0 pb-1">
              <Link href={filmUrl} className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-foreground/70 hover:text-foreground transition-colors">
                <ArrowLeftIcon size={11} weight="bold" /> Reviews de
              </Link>
              <h1 className="mt-1.5 font-serif text-3xl sm:text-5xl font-semibold leading-[1.05] tracking-tight [text-shadow:0_2px_24px_rgb(0_0_0/0.5)]">
                <Link href={filmUrl} className="hover:text-brand-orange transition-colors">{film.title}</Link>
                {film.releaseYear && <span className="ml-3 font-sans text-lg sm:text-2xl font-light text-foreground/60">{film.releaseYear}</span>}
              </h1>
              <StatsLine stats={stats.data} className="mt-3" />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[860px] mx-auto px-6 pt-14 pb-24">
        <div role="tablist" aria-label="Reviews do filme" className="inline-flex p-1 rounded-full bg-surface ring-1 ring-foreground/5">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => selectTab(t.id)}
              className={`px-4 py-1.5 rounded-full text-sm transition-colors ${tab === t.id ? "bg-foreground text-background font-semibold" : "text-brand-slate hover:text-foreground"}`}
            >
              {t.label}
              {counts[t.id] !== undefined && <span className={`ml-1.5 text-xs ${tab === t.id ? "text-background/60" : "text-brand-slate/60"}`}>{counts[t.id]}</span>}
            </button>
          ))}
        </div>

        <section role="tabpanel" className="mt-6">
          {!loaded ? (
            reviews.error || following.error ? (
              <Empty>Não foi possível carregar as reviews.</Empty>
            ) : (
              <div className="py-16 flex justify-center text-brand-slate/40"><CircleNotchIcon size={26} className="animate-spin" /></div>
            )
          ) : visible.length > 0 ? (
            <div className="divide-y divide-foreground/10 border-t border-foreground/10">
              {visible.map((review) => <ReviewRow key={review.id} review={review} />)}
            </div>
          ) : tab === "amigos" ? (
            <Empty>
              <UsersThreeIcon size={28} className="mx-auto mb-3 text-brand-slate/50" />
              Ninguém que você segue registrou este filme ainda.
              {all.length > 0 && (
                <button type="button" onClick={() => selectTab("todas")} className="mt-3 block mx-auto font-semibold text-foreground hover:text-brand-orange">
                  Ver as {all.length} {all.length === 1 ? "review" : "reviews"} de todo mundo
                </button>
              )}
            </Empty>
          ) : (
            <Empty>
              <ChatTextIcon size={28} className="mx-auto mb-3 text-brand-slate/50" />
              Ninguém registrou este filme ainda.
            </Empty>
          )}
        </section>
      </div>
    </>
  );
}

/** avatar à esquerda, "Review de fulano" e o card sem o autor */
function ReviewRow({ review }: { review: MovieReview }) {
  const profile = `/u/${review.user.username}`;
  return (
    <div className="flex gap-4 sm:gap-5 py-7">
      <Link href={profile} className="shrink-0">
        <Avatar name={review.user.name} username={review.user.username} avatar={review.user.avatar} size="md" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-brand-slate">
          Review de{" "}
          <Link href={profile} className="font-semibold text-foreground hover:text-brand-orange transition-colors">
            {review.user.name}
          </Link>
        </p>
        <ReviewCard review={review} hideMovie hideUser excerpt likeable className="" />
      </div>
    </div>
  );
}

/** "★ 4,3 ★★★★½ · 12 notas · 30 assistiram" */
function StatsLine({ stats, className = "" }: { stats: MovieStats | undefined; className?: string }) {
  if (!stats) return <div className={`h-5 ${className}`} />;
  const items: React.ReactNode[] = [];
  if (stats.averageRating !== null) {
    items.push(
      <span className="inline-flex items-center gap-1.5">
        <StarIcon size={13} weight="fill" className="text-brand-orange" />
        <span className="font-semibold text-foreground tabular-nums">{formatScore(stats.averageRating)}</span>
        <span className="hidden sm:inline-flex"><StarRating rating={toRating(stats.averageRating)} size={11} /></span>
      </span>,
    );
  }
  items.push(`${stats.ratingsCount} ${stats.ratingsCount === 1 ? "nota" : "notas"}`);
  items.push(`${stats.watchedCount} ${stats.watchedCount === 1 ? "assistiu" : "assistiram"}`);
  return (
    <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-foreground/70 ${className}`}>
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-2.5">
          {i > 0 && <span className="w-1 h-1 rounded-full bg-foreground/30" />}
          {item}
        </span>
      ))}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="py-20 text-center text-brand-slate">{children}</div>;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="pt-48 pb-24 px-6 text-center text-brand-slate">{children}</div>;
}

function Loading() {
  return (
    <div className="pt-48 pb-24 flex justify-center text-brand-slate/40">
      <CircleNotchIcon size={32} className="animate-spin" />
    </div>
  );
}
