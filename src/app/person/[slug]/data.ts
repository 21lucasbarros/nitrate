import { notFound } from "next/navigation";
import { fetchForMetadata, fetchPublicOrNotFound } from "@/lib/seo";
import type { MovieBackdrops } from "@/lib/types/user";
import type { PersonDetail } from "@/types/person";
import { signatureFilm, type PersonScene } from "./known-for";

/** A pessoa (slug ou, nos links antigos, o id do TMDB), buscada no servidor. Inexistente dá 404. */
export function getPerson(ref: string) {
  if (!/^[a-z0-9-]{1,100}$/i.test(ref)) notFound();
  return fetchPublicOrNotFound<PersonDetail>(`/people/${ref}`);
}

/** Uma cena do filme que marca a carreira dela, para o fundo do topo. Sem cena, null e o topo usa a foto. */
export async function getScene(person: PersonDetail | null): Promise<PersonScene | null> {
  const credit = person ? signatureFilm(person) : null;
  if (!credit) return null;
  const path = (await fetchForMetadata<MovieBackdrops>(`/movies/tmdb/${credit.tmdbId}/backdrops`))?.backdrops[0];
  return path ? { path, credit } : null;
}
