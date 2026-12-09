import type { Badge, UserSummary } from "./user";
import type { Achievement } from "@/types/person";

// Espelha AdminStatsDTO
export interface AdminStats {
  users: {
    total: number;
    new7d: number;
    new30d: number;
    newPrev7d: number; // cadastros da semana anterior (de 14 a 7 dias atrás)
    // quem usou o site logado no período; o registro começou com o painel
    active1d: number;
    active7d: number;
    active30d: number;
    verified: number; // e-mail confirmado
    withLogs: number; // já registraram ao menos um filme ou uma série
  };
  content: {
    reviews: number; // registros de filmes no diário (com ou sem texto)
    reviews7d: number;
    reviews30d: number;
    writtenReviews: number;
    movies: number;
    reviewLikes: number;
    reviewComments: number;
    lists: number;
    listLikes: number;
    listComments: number;
    follows: number;
    watchlist: number;
    badges: number;
    seriesReviews: number;
    seriesReviews7d: number;
    seriesReviews30d: number;
    seriesWrittenReviews: number;
    series: number;
    seriesReviewLikes: number;
    seriesReviewComments: number;
    seriesWatchlist: number;
    achievements: number;
    logsPrev7d: number; // registros de filmes e séries da semana anterior
  };
  days: AdminDay[]; // últimos 30 dias, do mais antigo para hoje
  ratings: { rating: number; count: number }[]; // de 0,5 a 5, filmes e séries juntos
  topMovies: AdminTopTitle[]; // mais registrados nos últimos 30 dias
  topSeries: AdminTopTitle[];
  recentReviews: AdminRecentReview[];
  recentUsers: { user: UserSummary; createdAt: string; lastSeenAt: string | null; reviews: number }[];
  topReviewers: { user: UserSummary; reviews: number }[]; // filmes e séries no mês
  topFollowed: { user: UserSummary; followers: number }[];
}

export interface AdminDay {
  date: string; // "2026-11-20"
  signups: number;
  reviews: number; // filmes
  seriesReviews: number;
  reviewers: number; // pessoas que registraram filme ou série
}

export interface AdminTopTitle {
  id: number | null; // só nos filmes
  tmdbId: number;
  slug: string | null;
  title: string;
  year: number | null;
  posterPath: string | null;
  logs: number;
  avgRating: number | null;
}

export interface AdminRecentReview {
  id: number;
  kind: "movie" | "series";
  user: UserSummary;
  title: string; // nas séries, com a temporada e o episódio ("Severance · T2E3")
  year: number | null;
  posterPath: string | null;
  rating: number | null;
  excerpt: string; // começo do texto, com a marcação do editor
  spoiler: boolean;
  createdAt: string;
}

// Espelha AdminBadgeAwardDTO
export interface BadgeAward {
  user: UserSummary;
  badge: Badge;
}

// Espelha AdminAchievementAwardDTO
export interface AchievementAward {
  user: UserSummary;
  achievement: Achievement;
}
