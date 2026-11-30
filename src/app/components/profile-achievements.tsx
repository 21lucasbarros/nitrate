"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleNotchIcon, CrownIcon, EyeIcon, EyeSlashIcon, HeartIcon, TrophyIcon } from "@phosphor-icons/react";

import { Avatar } from "./ui/avatar";
import { PersonPhoto } from "./ui/person-photo";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getUserAchievements, setAchievementHidden } from "@/lib/services/person-service";
import { isSuperfan, type Achievement } from "@/types/person";
import { achievementSubjectHref, personHref } from "@/utils/person-link";

/**
 * Aba Conquistas do perfil. A filmografia completa de um diretor ou ator e a conquista especial
 * "Maior fã" (de uma pessoa do TMDB ou de outra conta do Nitrate), com um card de fã de verdade.
 * Na própria aba, a dona pode tirar uma conquista do perfil (ela continua aqui, apagada, só para
 * ela) e colocar de volta.
 */
export function ProfileAchievements({ username, name, isMe }: { username: string; name: string; isMe: boolean }) {
  const achievements = useFetch(username, getUserAchievements);
  const [saving, setSaving] = useState<number | null>(null);

  if (!achievements.data) {
    return (
      <div className="py-24 flex justify-center text-brand-slate/40">
        {achievements.error ? "Não foi possível carregar as conquistas." : <CircleNotchIcon size={28} className="animate-spin" />}
      </div>
    );
  }

  const items = achievements.data;
  if (items.length === 0) {
    return (
      <div className="py-12 flex flex-col items-center gap-3 text-center text-brand-slate">
        <TrophyIcon size={32} weight="light" className="text-brand-slate/50" />
        {isMe ? (
          <p className="max-w-md">
            Veja todos os filmes de um diretor ou ator para ganhar sua primeira conquista. O quanto você já viu aparece na
            página de cada pessoa.
          </p>
        ) : (
          <p>{name} ainda não tem conquistas.</p>
        )}
      </div>
    );
  }

  const toggle = async (achievement: Achievement) => {
    const previous = items;
    const hidden = !achievement.hidden;
    setSaving(achievement.id);
    achievements.setData(items.map((a) => (a.id === achievement.id ? { ...a, hidden } : a)));
    try {
      await setAchievementHidden(achievement.id, hidden);
    } catch {
      achievements.setData(previous);
    } finally {
      setSaving(null);
    }
  };

  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((achievement) =>
        isSuperfan(achievement.type) ? (
          <SuperfanCard
            key={achievement.id}
            achievement={achievement}
            isMe={isMe}
            saving={saving === achievement.id}
            onToggle={() => toggle(achievement)}
          />
        ) : (
          <li
            key={achievement.id}
            className={`flex items-center gap-4 p-4 rounded-lg bg-surface ring-1 ${achievement.hidden ? "ring-foreground/5" : "ring-brand-orange/20"}`}
          >
            <Link
              href={personHref({ tmdbId: achievement.person.tmdbId ?? 0, slug: achievement.person.slug })}
              className={`group relative shrink-0 transition-opacity ${achievement.hidden ? "opacity-40" : ""}`}
            >
              <PersonPhoto
                name={achievement.person.name}
                profilePath={achievement.person.profilePath}
                sizes="64px"
                className="w-16 group-hover:ring-2 group-hover:ring-brand-orange transition-shadow"
              />
              <span className="absolute -bottom-1 -right-1 flex items-center justify-center size-6 rounded-full bg-brand-orange text-background ring-2 ring-surface">
                <TrophyIcon size={13} weight="fill" />
              </span>
            </Link>
            <div className="min-w-0 flex-1">
              <p
                className={`text-[11px] font-bold tracking-[0.15em] uppercase ${achievement.hidden ? "text-brand-slate/60" : "text-brand-orange"}`}
              >
                {achievement.hidden ? "Fora do perfil" : "Filmografia completa"}
              </p>
              <Link
                href={personHref({ tmdbId: achievement.person.tmdbId ?? 0, slug: achievement.person.slug })}
                className="mt-0.5 block font-semibold leading-tight truncate hover:text-brand-orange transition-colors"
              >
                {achievement.person.name}
              </Link>
              <p className="mt-1 text-xs text-brand-slate">
                Todos os {achievement.films} filmes · {achievedOn(achievement.achievedAt)}
              </p>
            </div>
            {isMe && (
              <button
                type="button"
                onClick={() => toggle(achievement)}
                disabled={saving === achievement.id}
                aria-label={achievement.hidden ? "Mostrar no perfil" : "Tirar do perfil"}
                title={achievement.hidden ? "Oculta para quem visita. Clique para mostrar no perfil" : "Tirar do perfil"}
                className="self-start shrink-0 -mr-1 -mt-1 p-1.5 rounded-md text-brand-slate hover:text-foreground hover:bg-foreground/10 transition-colors disabled:opacity-50"
              >
                {achievement.hidden ? <EyeSlashIcon size={16} /> : <EyeIcon size={16} />}
              </button>
            )}
          </li>
        )
      )}
    </ul>
  );
}

/** o card de fã: certificado, foto grande, coroa, corações e uma frase à altura */
function SuperfanCard({
  achievement,
  isMe,
  saving,
  onToggle,
}: {
  achievement: Achievement;
  isMe: boolean;
  saving: boolean;
  onToggle: () => void;
}) {
  const { person, hidden } = achievement;
  const userSubject = Boolean(person.username);
  const href = achievementSubjectHref(person);
  const line = fanLine(achievement);

  return (
    <li
      className={`relative sm:col-span-2 lg:col-span-3 overflow-hidden rounded-xl ring-1 bg-gradient-to-br from-amber-300/15 via-surface to-surface ${hidden ? "ring-foreground/5" : "ring-amber-300/40"}`}
    >
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-amber-300/10 blur-3xl" />
      <div
        className={`relative flex flex-col items-center gap-5 p-5 text-center sm:flex-row sm:items-center sm:p-6 sm:text-left ${hidden ? "opacity-50" : ""}`}
      >
        <Link href={href} className="relative shrink-0">
          {userSubject ? (
            <Avatar name={person.name} username={person.username!} avatar={person.avatar} size="xl" />
          ) : (
            <PersonPhoto
              name={person.name}
              profilePath={person.profilePath}
              size="h632"
              sizes="112px"
              className="w-24 sm:w-28 ring-2 ring-amber-300/60"
            />
          )}
          <span className="absolute -right-2 -top-2 flex size-9 items-center justify-center rounded-full bg-amber-300 text-background ring-4 ring-surface shadow-lg">
            <CrownIcon size={18} weight="fill" />
          </span>
        </Link>

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-300">
            {hidden ? "Fora do perfil" : "Certificado de maior fã"}
          </p>
          <Link href={href} className="mt-1 block truncate text-2xl font-bold hover:text-amber-300 transition-colors">
            {person.name}
          </Link>
          <p className="mt-1.5 text-sm text-brand-slate">{line}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 sm:justify-start">
            <span className="inline-flex items-center gap-0.5 text-amber-300" aria-label="cinco corações de fã">
              {Array.from({ length: 5 }).map((_, i) => (
                <HeartIcon key={i} size={14} weight="fill" />
              ))}
            </span>
            <span className="text-xs text-brand-slate">nível de fã: preocupante</span>
            <span className="text-xs text-brand-slate/50">· desde {achievedOn(achievement.achievedAt)}</span>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="hidden shrink-0 -rotate-6 flex-col items-center rounded-lg border-2 border-amber-300/60 px-3 py-2 text-center sm:flex"
        >
          <span className="text-lg font-black leading-none text-amber-300/90">100%</span>
          <span className="text-[9px] font-bold uppercase tracking-widest text-amber-300/70">fã</span>
        </div>
      </div>

      {isMe && (
        <button
          type="button"
          onClick={onToggle}
          disabled={saving}
          aria-label={hidden ? "Mostrar no perfil" : "Tirar do perfil"}
          title={hidden ? "Oculta para quem visita. Clique para mostrar no perfil" : "Tirar do perfil"}
          className="absolute right-3 top-3 p-1.5 rounded-md text-brand-slate hover:text-foreground hover:bg-foreground/10 transition-colors disabled:opacity-50"
        >
          {hidden ? <EyeSlashIcon size={16} /> : <EyeIcon size={16} />}
        </button>
      )}
    </li>
  );
}

// frases de fã, escolhidas pelo id para o card não mudar a cada renderização
const PERSON_FAN_LINES: ((films: number) => string)[] = [
  (films) => `Assistiu todos os ${films} filmes e ainda acha pouco.`,
  (films) => `Decorou os ${films} filmes e conta isso em qualquer jantar.`,
  () => "Tem pôster na parede, camiseta no armário e o nome na boca.",
  () => "Nível de fã: preocupante. Não há cura conhecida.",
  () => "Se fã fosse profissão, já estaria aposentado por tempo de serviço.",
];

const USER_FAN_LINES: ((films: number) => string)[] = [
  () => "Copia as notas, os favoritos e até o jeito de falar.",
  () => "Já sabe o que a pessoa vai assistir antes dela.",
  () => "Notificação ligada e stalking de review em dia.",
  () => "Fã de carteirinha, com direito a defender em qualquer discussão.",
];

function fanLine(achievement: Achievement): string {
  const lines = achievement.person.username ? USER_FAN_LINES : PERSON_FAN_LINES;
  return lines[achievement.id % lines.length](achievement.films);
}

/** "21 nov. 2026" */
function achievedOn(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
}
