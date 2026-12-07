import type { GenreSearchResult } from "@/types/search";

/** O catálogo filtrado pelo gênero: o de filmes (/movies?genero=Terror) ou, se só séries o têm, o de séries. */
export function genreHref(genre: GenreSearchResult, catalog: "movies" | "series" = genre.movies > 0 ? "movies" : "series"): string {
  return `/${catalog}?genero=${encodeURIComponent(genre.name)}`;
}
