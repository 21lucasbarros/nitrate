import type { Metadata } from "next";
import { OPEN_GRAPH_BASE, SITE_URL } from "@/lib/brand";
import { describe } from "@/lib/seo";
import type { MovieCredits, MovieStats } from "@/lib/services/movie-service";
import type { Movie } from "@/types/movie";
import { filmHref } from "@/utils/movie-link";
import { personCanonicalHref } from "@/utils/person-link";
import { backdropUrl, posterUrl } from "@/utils/poster";
import { JsonLd } from "@/app/components/json-ld";
import { getFilm, getFilmCredits, getFilmStats } from "./data";

type Props = { params: Promise<{ slug: string }> };

function filmTitle(movie: Movie): string {
  return movie.releaseYear ? `${movie.title} (${movie.releaseYear})` : movie.title;
}

/** duração no formato ISO 8601 do schema.org: 148 min → "PT2H28M" */
function isoDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return `PT${hours > 0 ? `${hours}H` : ""}${minutes % 60 > 0 || hours === 0 ? `${minutes % 60}M` : ""}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const movie = await getFilm((await params).slug);
  if (!movie) return { title: "Filme não encontrado", robots: { index: false } };
  const credits = await getFilmCredits(movie.id);

  const title = filmTitle(movie);
  const description =
    describe(movie.overview, 155) ??
    `${title}${movie.director ? `, de ${movie.director}` : ""}: notas, reviews e listas no Nitrate.`;
  const poster = posterUrl(movie.posterPath, "w500");
  // a cena do filme (paisagem) preenche a prévia grande do X, do LinkedIn e do WhatsApp; sem ela, o pôster
  const backdrop = backdropUrl(credits?.backdropPath, "w1280");
  const images = backdrop
    ? [{ url: backdrop, width: 1280, height: 720, alt: movie.title }]
    : poster
      ? [{ url: poster, width: 500, height: 750, alt: `Pôster de ${movie.title}` }]
      : undefined;

  return {
    title,
    description,
    alternates: { canonical: filmHref(movie) },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      type: "video.movie",
      title,
      description,
      url: filmHref(movie),
      images,
    },
    twitter: { card: backdrop ? "summary_large_image" : "summary", title, description, images: images?.map((image) => image.url) },
  };
}

/** Dados estruturados do filme (schema.org/Movie): o que o Google usa para entender e destacar a página. */
function movieJsonLd(movie: Movie, credits: MovieCredits | null, stats: MovieStats | null) {
  // só o endereço canônico (o do slug): sem slug, a pessoa entra só com o nome
  const personUrl = (person: { slug: string | null }) => {
    const path = personCanonicalHref(person);
    return path ? `${SITE_URL}${path}` : undefined;
  };
  const directors = credits?.directors.length
    ? credits.directors.map((person) => ({ "@type": "Person", name: person.name, url: personUrl(person) }))
    : movie.director
      ? movie.director.split(", ").map((name) => ({ "@type": "Person", name }))
      : undefined;
  const actors = credits?.cast.slice(0, 10).map((person) => ({
    "@type": "Person",
    name: person.name,
    url: personUrl(person),
  }));

  return {
    "@context": "https://schema.org",
    "@type": "Movie",
    name: movie.title,
    url: `${SITE_URL}${filmHref(movie)}`,
    image: posterUrl(movie.posterPath, "w500") ?? undefined,
    description: describe(movie.overview, 300),
    datePublished: movie.releaseDate ?? undefined,
    dateCreated: movie.releaseYear ? String(movie.releaseYear) : undefined,
    genre: movie.genres.length > 0 ? movie.genres : undefined,
    duration: credits?.runtime ? isoDuration(credits.runtime) : undefined,
    director: directors,
    actor: actors?.length ? actors : undefined,
    // só com nota da comunidade: a média vai de meia a cinco estrelas
    aggregateRating:
      stats && stats.averageRating !== null && stats.ratingsCount > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: stats.averageRating,
            ratingCount: stats.ratingsCount,
            bestRating: 5,
            worstRating: 0.5,
          }
        : undefined,
  };
}

export default async function FilmLayout({ children, params }: Props & { children: React.ReactNode }) {
  const movie = await getFilm((await params).slug);
  const [credits, stats] = movie ? await Promise.all([getFilmCredits(movie.id), getFilmStats(movie.id)]) : [null, null];
  return (
    <>
      {movie && <JsonLd data={movieJsonLd(movie, credits, stats)} />}
      {children}
    </>
  );
}
