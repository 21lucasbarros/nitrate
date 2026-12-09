import type { FranchiseSummary } from "./franchise";
import type { MovieSearchResult } from "./movie";
import type { PersonSummary } from "./person";
import type { SeriesSearchResult } from "./series";

// Espelha GlobalSearchDTO: a busca global, com os grupos e os itens de cada um do mais para o menos relevante.
// Tipos sem resultado não vêm

// Espelha GenreSearchResultDTO: quantos títulos do Nitrate têm o gênero
export interface GenreSearchResult {
  name: string;
  movies: number;
  series: number;
}

/**
 * por que um resultado entrou sem bater pelo nome: DIRECTOR/ACTOR (filme de uma pessoa), FRANCHISE (filme
 * ou série de uma franquia) ou MOVIE (a franquia de um filme); `name` é quem o trouxe
 */
export interface SearchRelation {
  kind: "DIRECTOR" | "ACTOR" | "FRANCHISE" | "MOVIE";
  name: string;
}

interface Hit<T> {
  relevance: number; // de 0 a 1
  related: SearchRelation | null;
  item: T;
}

export type SearchGroup =
  | { type: "FRANCHISE"; relevance: number; results: Hit<FranchiseSummary>[] }
  | { type: "MOVIE"; relevance: number; results: Hit<MovieSearchResult>[] }
  | { type: "SERIES"; relevance: number; results: Hit<SeriesSearchResult>[] }
  | { type: "PERSON"; relevance: number; results: Hit<PersonSummary>[] }
  | { type: "GENRE"; relevance: number; results: Hit<GenreSearchResult>[] };

export type SearchType = SearchGroup["type"];

export interface GlobalSearch {
  query: string;
  groups: SearchGroup[];
}

export const SEARCH_GROUP_LABELS: Record<SearchType, string> = {
  FRANCHISE: "Franquias",
  MOVIE: "Filmes",
  SERIES: "Séries",
  PERSON: "Pessoas",
  GENRE: "Gêneros",
};

/** "Direção de Christopher Nolan", "Da franquia Star Wars"… */
export function relationLabel(relation: SearchRelation): string {
  switch (relation.kind) {
    case "DIRECTOR":
      return `Direção de ${relation.name}`;
    case "ACTOR":
      return `Com ${relation.name}`;
    case "FRANCHISE":
      return `Da franquia ${relation.name}`;
    case "MOVIE":
      return `Franquia de ${relation.name}`;
  }
}

/**
 * A linha de baixo de um filme ou série nos resultados: o ano e, se a busca achou o título por outro
 * nome (o original, em outra língua), esse nome: "1994 · Cadena perpetua"
 */
export function resultDetails(year: number | null | undefined, alsoKnownAs?: string | null): string {
  return [year ? String(year) : null, alsoKnownAs].filter(Boolean).join(" · ");
}

/** "120 filmes · 8 séries" no Nitrate */
export function genreCounts(genre: GenreSearchResult): string {
  const parts: string[] = [];
  if (genre.movies > 0) parts.push(`${genre.movies} ${genre.movies === 1 ? "filme" : "filmes"}`);
  if (genre.series > 0) parts.push(`${genre.series} ${genre.series === 1 ? "série" : "séries"}`);
  return parts.join(" · ");
}
