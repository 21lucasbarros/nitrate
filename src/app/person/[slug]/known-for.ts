import type { PersonCredit, PersonDetail } from "@/types/person";

/**
 * Quem dirigiu vê primeiro o que dirigiu; atores, onde atuaram.
 * O departamento do TMDB nem sempre ajuda (ex.: James Gunn está como "Writing")
 */
export function directsFirst(person: PersonDetail): boolean {
  return person.department === "Directing" || (person.department !== "Acting" && person.directed.length > 0);
}

// no elenco, protagonista ou coprotagonista: aparecer no fundo de um filme não faz dele "o filme" da pessoa
const LEAD_BILLING = 1;

/**
 * O filme que melhor representa a carreira: entre os que dirigiu (ou em que foi protagonista),
 * o de nota alta no TMDB que muita gente viu. A nota pesa inteira e os votos em escala log, para um
 * sucesso enorme e mediano não passar à frente de um clássico (Chalamet: Me Chame Pelo Seu Nome e
 * as Dunas, e não Interestelar, onde ele aparece pouco).
 */
export function signatureFilm(person: PersonDetail): PersonCredit | null {
  const today = new Date().toISOString().slice(0, 10);
  const released = (c: PersonCredit) => !c.documentary && c.releaseDate && c.releaseDate <= today && c.tmdbRating !== null;
  const director = directsFirst(person);
  const leads = person.acted.filter((c) => released(c) && c.billing != null && c.billing <= LEAD_BILLING);
  const pool = director ? person.directed.filter(released) : leads.length > 0 ? leads : person.acted.filter(released);
  const score = (c: PersonCredit) => c.tmdbRating! * Math.log10(Math.max(c.tmdbVotes, 1));
  return pool.reduce<PersonCredit | null>((best, c) => (best === null || score(c) > score(best) ? c : best), null);
}

/** uma cena (backdrop do TMDB) de um filme da pessoa, para o fundo do topo */
export interface PersonScene {
  path: string;
  credit: PersonCredit;
}
