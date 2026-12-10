import type { Achievement } from "./person";

// Espelha FranchiseDTO: a coleção do TMDB, com os filmes em ordem de lançamento (os sem data no fim)
export interface FranchiseFilm {
  id: number | null; // já importado para o Nitrate?
  slug: string | null;
  tmdbId: number;
  title: string;
  releaseYear: number | null;
  releaseDate: string | null; // yyyy-mm-dd; nulo é anunciado, sem estreia marcada
  posterPath: string | null;
  tmdbRating: number | null; // 0 a 10; null com poucos votos
  nitrateRating: number | null; // média de 0,5 a 5; null se ninguém deu nota no Nitrate
  nitrateRatings: number;
  unofficial?: boolean; // na coleção, mas fora da série oficial: não conta no progresso nem nas conquistas
}

// uma série da franquia (as coleções do TMDB só têm filmes: o backend acha as séries pelo nome)
export interface FranchiseSeries {
  id: number | null;
  slug: string | null;
  tmdbId: number;
  name: string;
  firstAirYear: number | null;
  posterPath: string | null;
  nitrateRating: number | null;
  nitrateRatings: number;
}

export interface Franchise {
  slug: string;
  name: string; // sem o "Coleção" do TMDB
  tmdbCollectionId: number;
  overview: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  films: FranchiseFilm[];
  series?: FranchiseSeries[]; // em ordem de estreia; não contam no progresso (o backend antigo não manda)
  eras?: FranchiseEra[]; // pelo ator do protagonista, quando ele muda (007); vazio nas outras
  chronology?: FranchiseChronology[]; // a ordem da história, quando é outra (Alien, Star Wars); vazia nas outras
}

// um título na ordem da história: um dos `films` ou uma das `series`, pelo id do TMDB
export interface FranchiseChronology {
  type: "MOVIE" | "SERIES";
  tmdbId: number;
}

// os filmes de um ator no papel; `actorTmdbId` nulo junta os sem o personagem no elenco (o próximo, sem ator)
export interface FranchiseEra {
  actorTmdbId: number | null;
  actorName: string | null;
  actorSlug: string | null;
  profilePath: string | null;
  character: string | null;
  films: number[]; // tmdbIds, em ordem de lançamento
}

// Espelha FranchiseProgressDTO: quanto da franquia (já lançada) você viu
export interface FranchiseProgress {
  watched: number;
  total: number;
  achievement: Achievement | null; // franquia completa
  secretAchievement?: Achievement | null; // a relíquia secreta, só depois de conquistada (o backend antigo não manda)
  eraAchievements?: Achievement[]; // as eras completas
  watchedTmdbIds: number[];
  watchedSeriesTmdbIds?: number[]; // só marcam o pôster
}

// Espelha FranchiseSummaryDTO: uma franquia na busca (sem a coleção do TMDB, só o nome)
export interface FranchiseSummary {
  slug: string;
  name: string;
  posterPath: string | null;
  backdropPath: string | null;
  films: number | null;
  firstYear: number | null;
  lastYear: number | null;
}

/** "Franquia · 27 filmes · 1962–2026", sem o que a coleção não trouxe */
export function franchiseMeta(franchise: FranchiseSummary, label?: string): string {
  const years = franchise.firstYear === null ? null
    : franchise.firstYear === franchise.lastYear ? `${franchise.firstYear}` : `${franchise.firstYear}–${franchise.lastYear}`;
  const films = franchise.films === null ? null : `${franchise.films} ${franchise.films === 1 ? "filme" : "filmes"}`;
  return [label, films, years].filter(Boolean).join(" · ");
}
