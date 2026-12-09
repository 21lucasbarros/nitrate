import { shortDate } from "@/utils/format";

export interface Movie {
  id: number;
  title: string;
  releaseYear: number | null;
  rating: number | null;
  director: string | null;
  franchise: string | null;
  franchiseSlug?: string | null; // página da franquia (o backend antigo não manda)
  genres: string[];
  slug: string | null; // "superman-2025"
  posterPath: string | null;
  overview: string | null;
  releaseDate?: string | null; // yyyy-mm-dd; só vem no filme carregado direto (não nas reviews)
  released?: boolean; // antes da estreia dá para registrar e curtir, mas não dar nota
  rateable?: boolean; // a nota libera 2 semanas antes da estreia, para as pré-estreias
  rateableFrom?: string | null; // yyyy-mm-dd; quando a nota libera
}

/** já estreou; sem a informação, o filme conta como lançado (o backend tem a palavra final) */
export function isReleased(movie: Movie): boolean {
  return movie.released !== false;
}

/** dá para dar nota: 2 semanas antes da estreia (pré-estreias); o backend antigo só manda `released` */
export function canRate(movie: Movie): boolean {
  return movie.rateable ?? isReleased(movie);
}

/** antes de a nota liberar: quando ela libera */
export function rateLockLabel(movie: Movie): string {
  if (movie.rateableFrom) return `Liberada em ${shortDate(movie.rateableFrom)}, 2 semanas antes da estreia`;
  if (movie.releaseDate) return `Liberada na estreia, em ${shortDate(movie.releaseDate)}`;
  return "Liberada quando o filme estrear";
}

/** Resultado da busca no TMDB. `id` só existe se o filme já foi importado para o Nitrate. */
export interface MovieSearchResult {
  id: number | null;
  slug: string | null;
  tmdbId: number;
  title: string;
  releaseYear: number | null;
  posterPath: string | null;
  overview: string | null;
  rating: number | null;
  /** o título pelo qual a busca achou o filme, quando não é o `title` (o original, em outra língua) */
  alsoKnownAs?: string | null;
}
