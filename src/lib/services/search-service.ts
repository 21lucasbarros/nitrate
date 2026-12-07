import { apiFetch } from "../api-client";
import type { GlobalSearch } from "@/types/search";

/** Busca global: franquias, filmes, séries, pessoas e gêneros, já agrupados e na ordem de relevância. */
export function search(query: string): Promise<GlobalSearch> {
  return apiFetch<GlobalSearch>(`/search?q=${encodeURIComponent(query.normalize("NFC"))}`);
}

/** A mesma busca com mais resultados por grupo (até 20), para a página /buscar. */
export function searchAll(query: string): Promise<GlobalSearch> {
  return apiFetch<GlobalSearch>(`/search?q=${encodeURIComponent(query.normalize("NFC"))}&limit=20`);
}
