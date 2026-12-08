import { fetchPublicOrNotFound } from "@/lib/seo";
import type { Series } from "@/types/series";

/** A série, buscada no servidor (layout e página; o Next junta as duas buscas numa só). Slug inexistente dá 404. */
export function getSeries(slug: string) {
  return fetchPublicOrNotFound<Series>(`/series/slug/${encodeURIComponent(slug)}`);
}
