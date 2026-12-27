import { notFound, permanentRedirect } from "next/navigation";
import { fetchForMetadata, fetchPublicOrNotFound, lookupPublicOrNotFound } from "@/lib/seo";
import type { MovieBackdrops } from "@/lib/types/user";
import type { PersonDetail } from "@/types/person";
import { personCanonicalHref } from "@/utils/person-link";
import { signatureFilm, type PersonScene } from "./known-for";

/**
 * A pessoa, buscada no servidor (metadata, layout e página, que rodam ao mesmo tempo: por isso o
 * endereço é resolvido aqui, antes de qualquer busca guardada no cache em disco do Next).
 * - "Ben-Stiller": 308 para "ben-stiller" sem buscar nada (o slug do backend é sempre minúsculo).
 * - "7399" (links antigos, o app e quem não tem slug): consulta sem cache, porque qualquer id do TMDB
 *   responde e guardar cada um enchia o cache sem reaproveitar; com slug, 308 para ele.
 * - "ben-stiller": a busca guardada por uma hora.
 * Inexistente dá 404.
 */
export async function getPerson(ref: string): Promise<PersonDetail | null> {
  if (!/^[a-z0-9-]{1,100}$/i.test(ref)) notFound();
  if (/[A-Z]/.test(ref)) permanentRedirect(`/person/${ref.toLowerCase()}`);

  const numeric = /^\d+$/.test(ref);
  const person = numeric
    ? await lookupPublicOrNotFound<PersonDetail>(`/people/${ref}`)
    : await fetchPublicOrNotFound<PersonDetail>(`/people/${ref}`);
  // o destino sempre minúsculo: um slug com maiúscula voltaria ao 308 de cima, em loop
  const canonical = person && personCanonicalHref(person);
  if (canonical && canonical !== `/person/${ref}`) permanentRedirect(canonical);
  return person;
}

/**
 * Uma cena do filme que marca a carreira dela, para o fundo do topo: a principal do TMDB, a mesma da
 * página do filme, trocada no backend quando é uma cópia ampliada e borrada. Com o backend antigo
 * (sem /scene), a primeira das cenas. Sem cena, null e o topo usa a foto. Guardada por uma hora mesmo
 * para quem não tem slug: o endereço é o do filme, tirado da filmografia que o backend devolveu, e não
 * o que veio na URL.
 */
export async function getScene(person: PersonDetail | null): Promise<PersonScene | null> {
  const credit = person ? signatureFilm(person) : null;
  if (!credit) return null;
  const scene = await fetchForMetadata<{ path: string | null }>(`/movies/tmdb/${credit.tmdbId}/scene`);
  const path = scene ? scene.path : (await fetchForMetadata<MovieBackdrops>(`/movies/tmdb/${credit.tmdbId}/backdrops`))?.backdrops[0];
  return path ? { path, credit } : null;
}
