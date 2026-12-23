// Espelha PersonSummaryDTO, PersonDetailDTO e PersonCreditDTO do backend (dados do TMDB)
export interface PersonSummary {
  tmdbId: number;
  name: string;
  slug: string | null; // endereço da pessoa ("ben-stiller"); nulo, o link usa o id
  profilePath: string | null;
  department: string | null; // "Acting" | "Directing" | ...
  knownFor: string[];
  popularity?: number; // a do TMDB (o backend antigo não manda)
}

export interface PersonCredit {
  id: number | null; // filme ou série já importado para o Nitrate?
  slug: string | null;
  tmdbId: number;
  title: string;
  releaseYear: number | null;
  releaseDate: string | null; // yyyy-mm-dd
  posterPath: string | null;
  role: string | null; // personagem ou função
  billing?: number | null; // só no elenco: posição nos créditos, 0 = protagonista (o backend antigo não manda)
  tmdbRating: number | null; // 0 a 10; null com poucos votos
  tmdbVotes: number;
  nitrateRating: number | null; // média de 0,5 a 5; null se ninguém deu nota no Nitrate
  nitrateRatings: number;
  documentary?: boolean; // documentário, show ou coletânea de clipes (o backend antigo não manda)
  episodes?: number | null; // só nas séries: em quantos episódios aparece
}

export interface PersonDetail {
  tmdbId: number;
  name: string;
  slug: string | null; // nulo se o nome não tem versão em letras latinas
  profilePath: string | null;
  department: string | null;
  biography: string | null;
  birthday: string | null; // yyyy-mm-dd
  deathday: string | null;
  directed: PersonCredit[];
  acted: PersonCredit[];
  series?: PersonCredit[]; // séries em que atuou (o backend antigo não manda)
}

// Espelha FavoritePersonDTO: ator/atriz ou diretor(a) favorito no perfil
export interface FavoritePerson {
  tmdbId: number;
  name: string;
  profilePath: string | null;
  slug: string | null;
}

// Espelha PersonProgressDTO: quanto da filmografia (já lançada) de uma pessoa você viu
export interface PersonProgress {
  watched: number;
  total: number;
  achievement: Achievement | null; // filmografia completa
  watchedTmdbIds?: number[]; // filmes dela que você registrou (o backend antigo não manda)
  watchedSeriesTmdbIds?: number[]; // séries, idem
}

// Espelha AchievementDTO: conquista do perfil. Nas de franquia (as relíquias), `person` é a franquia:
// `tmdbId` é o id da coleção, `profilePath` o pôster dela e `slug` o endereço da página
export type AchievementType =
  | "FILMOGRAFIA_COMPLETA"
  | "MAIOR_FAN"
  | "MAIOR_FAN_USUARIO"
  | "FRANQUIA_COMPLETA"
  | "RELIQUIA_SECRETA"
  | "ERA_COMPLETA"; // uma era da franquia (o 007 de um ator): aqui `person` é o ator e `slug` o endereço da franquia

export interface Achievement {
  id: number;
  type: AchievementType;
  person: {
    tmdbId: number | null; // nulo quando o assunto é uma conta do Nitrate
    name: string;
    profilePath: string | null;
    slug: string | null;
    username?: string | null; // preenchido quando o assunto é um usuário do Nitrate
    avatar?: string | null; // foto do usuário, nesse caso
  };
  films: number; // quantos filmes eram quando foi conquistada
  hidden: boolean; // só a dona recebe as ocultas
  achievedAt: string;
  rarity?: number | null; // nas relíquias: % das contas do Nitrate que têm a mesma (o backend antigo não manda)
  franchiseTmdbId?: number | null; // nas relíquias: a coleção do TMDB da franquia
  // capítulo de um universo (Thor no MCU: `chapterOf` é a chave do universo) ou era arquivada (a franquia se
  // divide em sagas); nulo nas outras. O backend antigo não manda
  level?: "CHAPTER" | "RETIRED" | null;
  chapterOf?: number | null;
  // no perfil, na relíquia de um universo: os capítulos que a conta fechou e quantos o universo tem
  chapters?: Achievement[] | null;
  chaptersTotal?: number | null;
}

/**
 * O card de um universo ainda não completo, só na aba Conquistas: junta os capítulos que a conta já
 * fechou. Não é uma conquista (sem id); `person` é o universo, como nas relíquias.
 */
export interface UniverseInProgress extends Omit<Achievement, "id"> {
  id: null;
  inProgress: true;
}

export type ProfileAchievement = Achievement | UniverseInProgress;

export function isUniverseInProgress(item: ProfileAchievement): item is UniverseInProgress {
  return item.id === null;
}

/** as conquistas de verdade da lista do perfil, com os capítulos que vêm dentro dos cards (o painel de admin revoga uma a uma) */
export function flattenAchievements(items: ProfileAchievement[]): Achievement[] {
  return items.flatMap((item) => [...(isUniverseInProgress(item) ? [] : [item]), ...(item.chapters ?? [])]);
}

/** "Maior fã" de uma pessoa do TMDB ou de uma conta do Nitrate */
export function isSuperfan(type: AchievementType): boolean {
  return type === "MAIOR_FAN" || type === "MAIOR_FAN_USUARIO";
}

/** as conquistas de franquia: a da franquia completa, a secreta e a de cada era */
export function isRelic(type: AchievementType): boolean {
  return type === "FRANQUIA_COMPLETA" || type === "RELIQUIA_SECRETA" || type === "ERA_COMPLETA";
}

export function achievementLabel(type: AchievementType): string {
  if (isSuperfan(type)) return "Maior fã";
  if (type === "RELIQUIA_SECRETA") return "Relíquia secreta";
  if (type === "ERA_COMPLETA") return "Relíquia de era";
  return type === "FRANQUIA_COMPLETA" ? "Relíquia" : "Filmografia completa";
}

/** o rótulo com o nível: "Capítulo" dentro de um universo, a era arquivada marcada; nas outras, o do tipo */
export function achievementLevelLabel(achievement: Pick<Achievement, "type" | "level">): string {
  if (achievement.level === "CHAPTER") return "Capítulo";
  if (achievement.level === "RETIRED") return `${achievementLabel(achievement.type)} (arquivada)`;
  return achievementLabel(achievement.type);
}

// Espelha FavoritePeopleDTO: as duas listas, cada uma em ordem
export interface FavoritePeople {
  actors: FavoritePerson[];
  directors: FavoritePerson[];
}

export type FavoritePeopleKind = keyof FavoritePeople;

const DEPARTMENTS: Record<string, string> = {
  Acting: "Atuação",
  Directing: "Direção",
  Writing: "Roteiro",
  Production: "Produção",
  Editing: "Montagem",
  Camera: "Fotografia",
  Sound: "Som",
  Art: "Direção de arte",
};

export function departmentLabel(department: string | null): string | null {
  if (!department) return null;
  return DEPARTMENTS[department] ?? department;
}
