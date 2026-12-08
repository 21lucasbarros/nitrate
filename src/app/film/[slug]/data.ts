import { fetchPublicOrNotFound } from "@/lib/seo";
import type { Movie } from "@/types/movie";

/** O filme, buscado no servidor (layout e página; o Next junta as duas buscas numa só). Slug inexistente dá 404. */
export function getFilm(slug: string) {
  return fetchPublicOrNotFound<Movie>(`/movies/slug/${encodeURIComponent(slug)}`);
}
