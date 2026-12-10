import { apiFetch } from "../api-client";
import type { Franchise, FranchiseCatalogItem, FranchiseCategory, FranchiseProgress, FranchiseSummary } from "@/types/franchise";

/** o catálogo: as franquias conhecidas, com a ficha e de que franquia cada uma é parte */
export function getFranchiseCatalog(): Promise<FranchiseCatalogItem[]> {
  return apiFetch<FranchiseCatalogItem[]>("/franchises");
}

/** busca franquias no backend: sem acentos, tolerante a erros, nomes originais, apelidos e ordenação por relevância */
export function searchFranchises(
  query: string,
  { limit = 20, category }: { limit?: number; category?: FranchiseCategory | null } = {},
): Promise<FranchiseSummary[]> {
  const params = new URLSearchParams({ q: query.normalize("NFC"), limit: String(limit) });
  if (category) params.set("category", category);
  return apiFetch<FranchiseSummary[]>(`/franchises/search?${params}`);
}

/** a franquia ("toy-story") com todos os filmes da saga */
export function getFranchise(slug: string): Promise<Franchise> {
  return apiFetch<Franchise>(`/franchises/${encodeURIComponent(slug)}`);
}

/** quanto da franquia eu vi (e a conquista, se completei) */
export function getFranchiseProgress(slug: string): Promise<FranchiseProgress> {
  return apiFetch<FranchiseProgress>(`/users/me/franchises/${encodeURIComponent(slug)}/progress`);
}
