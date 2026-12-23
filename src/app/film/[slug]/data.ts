import { permanentRedirect } from "next/navigation";
import { fetchForMetadata, fetchPublicOrNotFound, lookupPublicOrNotFound } from "@/lib/seo";
import type { MovieCredits, MovieStats } from "@/lib/services/movie-service";
import type { Movie } from "@/types/movie";
import { filmHref } from "@/utils/movie-link";

/**
 * Slug de reserva que o backend dá quando o título não tem letras latinas (japonês, cirílico...):
 * "filme-535075-2001", com o id do TMDB. Quando o backend troca pelo slug do título, o endereço antigo
 * continua valendo e redireciona para o novo.
 */
const FALLBACK_SLUG = /^filme-([1-9]\d{0,9})-\d{4}$/;

/** O filme, buscado no servidor (layout e página; o Next junta as duas buscas numa só). Slug inexistente dá 404. */
export async function getFilm(slug: string) {
  const tmdbId = FALLBACK_SLUG.exec(slug)?.[1];
  if (!tmdbId) return fetchPublicOrNotFound<Movie>(`/movies/slug/${encodeURIComponent(slug)}`);

  // pelo id do TMDB: se o slug do filme já mudou, 308 para o endereço novo (o Google troca no índice).
  // Só consulta: um slug desses só existe depois da importação, então filme fora do catálogo é 404
  // (inventar "filme-{id}-2000" não importa nada)
  const movie = await lookupPublicOrNotFound<Movie>(`/movies/lookup/tmdb/${tmdbId}`);
  if (movie?.slug && movie.slug !== slug) permanentRedirect(filmHref(movie));
  return movie;
}

/** Elenco, direção e duração, para os dados estruturados e a prévia do link. Null se a API falhar. */
export function getFilmCredits(id: number) {
  return fetchForMetadata<MovieCredits>(`/movies/${id}/credits`);
}

/** Nota média e número de notas da comunidade, para os dados estruturados. Null se a API falhar. */
export function getFilmStats(id: number) {
  return fetchForMetadata<MovieStats>(`/movies/${id}/stats`);
}
