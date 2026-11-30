import { apiFetch } from "../api-client";
import type { AchievementAward, AdminStats, BadgeAward } from "../types/admin";
import type { MovieList, MovieListRequest } from "../types/list";
import type { Achievement } from "@/types/person";
import type { Badge } from "../types/user";

export function getAdminStats(): Promise<AdminStats> {
  return apiFetch<AdminStats>("/admin/stats");
}

export function getBadgeCatalog(): Promise<Badge[]> {
  return apiFetch<Badge[]>("/admin/badges/catalog");
}

/** todos os selos concedidos, do mais recente para o mais antigo */
export function getBadgeAwards(): Promise<BadgeAward[]> {
  return apiFetch<BadgeAward[]>("/admin/badges");
}

export function getUserBadges(username: string): Promise<Badge[]> {
  return apiFetch<Badge[]>(`/admin/users/${encodeURIComponent(username)}/badges`);
}

/** concede o selo, ou só troca a nota se a pessoa já o tem */
export function awardBadge(username: string, type: string, note: string): Promise<Badge> {
  return apiFetch<Badge>(`/admin/users/${encodeURIComponent(username)}/badges/${encodeURIComponent(type)}`, {
    method: "PUT",
    body: JSON.stringify({ note }),
  });
}

export function revokeBadge(username: string, type: string): Promise<void> {
  return apiFetch<void>(`/admin/users/${encodeURIComponent(username)}/badges/${encodeURIComponent(type)}`, {
    method: "DELETE",
  });
}

/** conquistas concedidas à mão, da mais recente para a mais antiga */
export function getAchievementAwards(): Promise<AchievementAward[]> {
  return apiFetch<AchievementAward[]>("/admin/achievements");
}

/** concede a "Maior fã" de uma pessoa; `person` é o slug ou o id do TMDB */
export function awardSuperfan(username: string, person: string): Promise<Achievement> {
  return apiFetch<Achievement>(`/admin/users/${encodeURIComponent(username)}/achievements/MAIOR_FAN`, {
    method: "PUT",
    body: JSON.stringify({ subject: person }),
  });
}

/** concede a "Maior fã" de uma conta do Nitrate; `user` é o @ */
export function awardSuperfanUser(username: string, user: string): Promise<Achievement> {
  return apiFetch<Achievement>(`/admin/users/${encodeURIComponent(username)}/achievements/MAIOR_FAN_USUARIO`, {
    method: "PUT",
    body: JSON.stringify({ subject: user }),
  });
}

export function revokeAchievement(id: number): Promise<void> {
  return apiFetch<void>(`/admin/achievements/${id}`, { method: "DELETE" });
}

/** listas do Nitrate: todas, inclusive as privadas (rascunhos) */
export function getOfficialListsAdmin(): Promise<MovieList[]> {
  return apiFetch<MovieList[]>("/admin/lists");
}

/** completa (todos os filmes), para o editor */
export function getOfficialListAdmin(id: number): Promise<MovieList> {
  return apiFetch<MovieList>(`/admin/lists/${id}`);
}

export function createOfficialList(data: MovieListRequest): Promise<MovieList> {
  return apiFetch<MovieList>("/admin/lists", { method: "POST", body: JSON.stringify(data) });
}

/** substitui tudo: nome, descrição, visibilidade e os filmes */
export function updateOfficialList(id: number, data: MovieListRequest): Promise<MovieList> {
  return apiFetch<MovieList>(`/admin/lists/${id}`, { method: "PUT", body: JSON.stringify(data) });
}

export function deleteOfficialList(id: number): Promise<void> {
  return apiFetch<void>(`/admin/lists/${id}`, { method: "DELETE" });
}
