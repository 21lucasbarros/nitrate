import { notFound } from "next/navigation";
import { fetchPublicOrNotFound } from "@/lib/seo";
import type { PersonDetail } from "@/types/person";

/** A pessoa (slug ou, nos links antigos, o id do TMDB), buscada no servidor. Inexistente dá 404. */
export function getPerson(ref: string) {
  if (!/^[a-z0-9-]{1,100}$/i.test(ref)) notFound();
  return fetchPublicOrNotFound<PersonDetail>(`/people/${ref}`);
}
