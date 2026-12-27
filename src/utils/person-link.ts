import { isRelic, type Achievement } from "@/types/person";
import { franchiseHref } from "./franchise-link";

/**
 * Página da pessoa: /person/ben-stiller. Sem slug (nome fora do alfabeto latino), /person/{id do TMDB},
 * que abre a página dela mesma e é o endereço público até o backend dar um slug a ela.
 */
export function personHref(person: { tmdbId: number; slug?: string | null }): string {
  return `/person/${person.slug ?? person.tmdbId}`;
}

/**
 * O endereço canônico do slug, sempre minúsculo, para a busca e os dados estruturados. Sem slug, null:
 * quem precisa de um endereço para ela usa o /person/{id}.
 */
export function personCanonicalHref(person: { slug?: string | null }): string | null {
  return person.slug ? `/person/${person.slug.toLowerCase()}` : null;
}

/**
 * O assunto de uma conquista: a página do usuário, a da franquia ou a da pessoa do TMDB. Pessoa sem slug
 * e sem id dá null: sem endereço, o card mostra o mesmo conteúdo sem link (e nunca /person/0).
 */
export function achievementSubjectHref(achievement: Pick<Achievement, "type" | "person">): string | null {
  const { person } = achievement;
  if (person.username) return `/u/${person.username}`;
  if (isRelic(achievement.type)) return person.slug ? franchiseHref({ slug: person.slug }) : "/movies";
  if (person.tmdbId != null) return personHref({ tmdbId: person.tmdbId, slug: person.slug });
  return person.slug ? `/person/${person.slug}` : null;
}
