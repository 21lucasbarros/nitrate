import type { Achievement } from "@/types/person";

/** Página da pessoa: /person/ben-stiller (ou /person/{id do TMDB}, que redireciona, se faltar o slug). */
export function personHref(person: { tmdbId: number; slug?: string | null }): string {
  return `/person/${person.slug ?? person.tmdbId}`;
}

/** O assunto de uma conquista: a página do usuário ou a da pessoa do TMDB. */
export function achievementSubjectHref(person: Achievement["person"]): string {
  if (person.username) return `/u/${person.username}`;
  return personHref({ tmdbId: person.tmdbId ?? 0, slug: person.slug });
}
