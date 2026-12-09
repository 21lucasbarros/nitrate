import { apiFetch } from "../api-client";
import type { Franchise, FranchiseCatalogItem, FranchiseProgress } from "@/types/franchise";

/** o catálogo: as franquias conhecidas, com a ficha e de que franquia cada uma é parte */
export function getFranchiseCatalog(): Promise<FranchiseCatalogItem[]> {
  return apiFetch<FranchiseCatalogItem[]>("/franchises");
}

/** a franquia ("toy-story") com todos os filmes da saga */
export function getFranchise(slug: string): Promise<Franchise> {
  return apiFetch<Franchise>(`/franchises/${encodeURIComponent(slug)}`);
}

/** quanto da franquia eu vi (e a conquista, se completei) */
export function getFranchiseProgress(slug: string): Promise<FranchiseProgress> {
  return apiFetch<FranchiseProgress>(`/users/me/franchises/${encodeURIComponent(slug)}/progress`);
}
