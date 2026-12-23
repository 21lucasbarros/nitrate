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
  partOnly?: boolean; // só de uma das partes (Animais Fantásticos em Harry Potter): conta no progresso dela, não no da franquia
}

// uma série juntada à franquia, com a relíquia própria (Homem de Ferro no MCU, Creed em Rocky)
export interface FranchisePart {
  slug: string; // o endereço da franquia que ela era
  name: string;
  films: number[]; // tmdbIds, em ordem de lançamento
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
  catalog?: FranchiseCatalogCard | null; // a ficha, só nas franquias do catálogo
  relations?: FranchiseRelation[]; // as ligadas a esta, já do lado dela; vazia fora do catálogo
  parts?: FranchisePart[]; // vazia nas sem partes (o backend antigo não manda)
}

export type FranchiseType = "UNIVERSO" | "FRANQUIA" | "SAGA";
export type FranchiseSource = "ORIGINAL" | "LIVRO" | "QUADRINHOS" | "JOGO" | "BRINQUEDO" | "TV" | "MANGA_ANIME" | "ATRACAO" | "OUTRA";
export type FranchiseCategory = "FICCAO_FANTASIA" | "SUPER_HEROIS" | "ACAO" | "ANIMACAO" | "TERROR" | "DRAMA_COMEDIA";

// Espelha FranchiseDTO.Catalog: a ficha do catálogo
export interface FranchiseCatalogCard {
  type: FranchiseType;
  source: FranchiseSource;
  category: FranchiseCategory;
  originalName: string;
  studio: string | null;
  genres: string[];
}

/**
 * Como a franquia se liga a esta, do lado desta: PART_OF (esta é parte dela), CONTAINS, APPEARS_IN
 * (parte dos filmes desta está no universo), FEATURES, SPIN_OFF_OF, HAS_SPIN_OFF, SAME_UNIVERSE, CROSSOVER
 */
export type FranchiseRelationType =
  | "PART_OF" | "CONTAINS" | "APPEARS_IN" | "FEATURES" | "SPIN_OFF_OF" | "HAS_SPIN_OFF" | "SAME_UNIVERSE" | "CROSSOVER";

export interface FranchiseRelation {
  type: FranchiseRelationType;
  franchise: FranchiseSummary;
}

// Espelha FranchiseCatalogItemDTO: uma franquia na página do catálogo
export interface FranchiseCatalogItem {
  slug: string;
  name: string;
  originalName: string;
  aliases?: string[]; // outros nomes que a busca aceita ("Thor" → MCU); o backend antigo não manda
  type: FranchiseType;
  source: FranchiseSource;
  category: FranchiseCategory;
  studio: string | null;
  genres: string[];
  parents: string[]; // endereços das franquias de que esta é parte
  posterPath: string | null;
  backdropPath: string | null;
  films: number | null;
  firstYear: number | null;
  lastYear: number | null;
}

export const FRANCHISE_TYPE_LABEL: Record<FranchiseType, string> = {
  UNIVERSO: "Universo compartilhado",
  FRANQUIA: "Franquia",
  SAGA: "Saga",
};

export const FRANCHISE_SOURCE_LABEL: Record<FranchiseSource, string | null> = {
  ORIGINAL: null, // original do cinema: não precisa dizer
  LIVRO: "Baseada em livros",
  QUADRINHOS: "Baseada em quadrinhos",
  JOGO: "Baseada em jogos",
  BRINQUEDO: "Baseada em brinquedos",
  TV: "Nascida na TV",
  MANGA_ANIME: "Baseada em mangá",
  ATRACAO: "Baseada em atração de parque",
  OUTRA: null,
};

export const FRANCHISE_CATEGORIES: { value: FranchiseCategory; label: string }[] = [
  { value: "FICCAO_FANTASIA", label: "Ficção, fantasia e aventura" },
  { value: "SUPER_HEROIS", label: "Super-heróis" },
  { value: "ACAO", label: "Ação e espionagem" },
  { value: "ANIMACAO", label: "Animação" },
  { value: "TERROR", label: "Terror" },
  { value: "DRAMA_COMEDIA", label: "Drama e comédia" },
];

/** "1977–2019", sem os anos que a coleção não trouxe */
export function franchiseYears(first: number | null, last: number | null): string | null {
  if (first === null) return null;
  return first === last || last === null ? `${first}` : `${first}–${last}`;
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
  // o progresso de cada parte, que vale a conquista dela sem completar a franquia; no universo, também os
  // outros capítulos dele (Homem-Aranha (MCU), Hulk)
  parts?: FranchisePartProgress[];
  chapterOf?: { slug: string; name: string } | null; // o universo de que esta franquia é capítulo, depois de completá-la
}

export interface FranchisePartProgress {
  slug: string; // o de FranchisePart (ou o da franquia, nos outros capítulos do universo)
  watched: number;
  total: number;
  achievement: Achievement | null;
  name?: string; // o backend antigo não manda
  chapter?: boolean; // capítulo do universo: sem relíquia própria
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
  type?: FranchiseType | null; // nas do catálogo (o backend antigo não manda)
}

/** "Franquia · 27 filmes · 1962–2026", sem o que a coleção não trouxe; o universo e a saga dizem o que são */
export function franchiseMeta(franchise: FranchiseSummary, label?: string): string {
  const kind = franchise.type && franchise.type !== "FRANQUIA" ? FRANCHISE_TYPE_LABEL[franchise.type] : label;
  const films = franchise.films === null ? null : `${franchise.films} ${franchise.films === 1 ? "filme" : "filmes"}`;
  return [kind, films, franchiseYears(franchise.firstYear, franchise.lastYear)].filter(Boolean).join(" · ");
}
