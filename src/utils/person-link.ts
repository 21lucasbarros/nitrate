import { isRelic, type Achievement } from "@/types/person";
import { franchiseHref } from "./franchise-link";

/** Página da pessoa: /person/ben-stiller (ou /person/{id do TMDB}, que redireciona, se faltar o slug). */
export function personHref(person: { tmdbId: number; slug?: string | null }): string {
  return `/person/${person.slug ?? person.tmdbId}`;
}

/** O assunto de uma conquista: a página do usuário, a da franquia ou a da pessoa do TMDB. */
export function achievementSubjectHref(achievement: Pick<Achievement, "type" | "person">): string {
  const { person } = achievement;
  if (person.username) return `/u/${person.username}`;
  if (isRelic(achievement.type)) return person.slug ? franchiseHref({ slug: person.slug }) : "/movies";
  return personHref({ tmdbId: person.tmdbId ?? 0, slug: person.slug });
}
