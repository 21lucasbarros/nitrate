import type { Movie } from "@/types/movie";
import type { Series } from "@/types/series";

// Espelha RetrospectiveDTO do backend
export interface RankedItem {
  name: string;
  count: number;
}

export interface RetrospectiveFilm {
  movie: Movie;
  rating: number | null;
  liked: boolean;
  watchedOn: string; // yyyy-mm-dd
}

export interface Retrospective {
  username: string;
  name: string;
  month: string; // "2026-10"
  filmsCount: number;
  reviewsCount: number;
  likesCount: number;
  averageRating: number | null;
  ratingDistribution: Record<string, number>; // "0.5" .. "5.0"
  topDirectors: RankedItem[];
  topGenres: RankedItem[];
  topActors: RankedItem[];
  favorites: RetrospectiveFilm[];
  films: RetrospectiveFilm[];
  seriesCount: number; // séries diferentes registradas no mês (à parte dos filmes)
  series: RetrospectiveSeries[]; // em ordem de quando assistiu
}

export interface RetrospectiveSeries {
  series: Series;
  seasonNumber: number | null; // null = a série inteira
  episodeNumber: number | null; // null = a temporada inteira
  rating: number | null;
  liked: boolean;
  watchedOn: string; // yyyy-mm-dd
}

// Espelha AnnualRetrospectiveDTO do backend
export interface AnnualRetrospective {
  username: string;
  name: string;
  year: number;
  filmsCount: number; // registros de filmes (reassistidos contam de novo)
  reviewsCount: number;
  likesCount: number;
  rewatchCount: number;
  daysWatched: number; // dias diferentes com algum filme ou série
  averageRating: number | null;
  ratingDistribution: Record<string, number>; // "0.5" .. "5.0"
  topDirectors: RankedItem[];
  topGenres: RankedItem[];
  topActors: RankedItem[]; // só quem aparece em 3+ filmes do ano
  favorites: RetrospectiveFilm[]; // até 10, sem repetir filme
  firstFilm: RetrospectiveFilm | null;
  lastFilm: RetrospectiveFilm | null;
  months: MonthCount[]; // os 12 meses, de janeiro a dezembro
  seriesCount: number; // séries diferentes
  seriesEntriesCount: number; // registros de séries
  topSeries: TopSeries[]; // a primeira é a série do ano
  seriesStats?: SeriesStats; // opcional enquanto um backend anterior às séries estiver no ar
}

/** números das séries; gêneros e criadores contam séries diferentes, não registros */
export interface SeriesStats {
  episodes: number;
  seasons: number; // temporadas inteiras
  completeSeries: number; // séries inteiras
  reviewsCount: number;
  likesCount: number;
  rewatchCount: number;
  averageRating: number | null;
  topGenres: RankedItem[];
  topCreators: RankedItem[]; // só quem criou 2+ séries do ano
  mostWatched: TopSeries | null; // a série com mais registros
  bingeDay: BingeDay | null; // o dia com mais registros (3 ou mais)
}

export interface BingeDay {
  date: string; // yyyy-mm-dd
  entries: number; // registros de série no dia
  series: Series; // a mais registrada no dia
  seriesEntries: number; // registros dela no dia
}

export interface MonthCount {
  month: string; // "2026-01"
  films: number;
  series: number;
}

export interface TopSeries {
  series: Series;
  rating: number | null; // a maior nota da série no ano
  liked: boolean;
  entries: number; // quantos registros a série teve no ano
}
