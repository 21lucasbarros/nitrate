"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircleIcon, CircleNotchIcon, CrownIcon, EyeIcon, EyeSlashIcon, HeartIcon, InfoIcon, TrophyIcon } from "@phosphor-icons/react";

import { Avatar } from "./ui/avatar";
import { PersonPhoto } from "./ui/person-photo";
import { RELIC_TONES } from "./ui/relic-emblem";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getUserAchievements, setAchievementHidden, setRelicsHidden } from "@/lib/services/person-service";
import { isRelic, isSuperfan, isUniverseInProgress, type Achievement, type ProfileAchievement } from "@/types/person";
import { franchiseHref } from "@/utils/franchise-link";
import { achievementSubjectHref } from "@/utils/person-link";
import { backdropUrl } from "@/utils/poster";
import { achievementRelic, rarityLabel } from "@/utils/relics";

/**
 * Aba Conquistas do perfil. A filmografia completa de um diretor ou ator, as relíquias (a franquia
 * completa, com o emblema e o nome de fã da saga, e as secretas) e a conquista especial
 * "Maior fã" (de uma pessoa do TMDB ou de outra conta do Nitrate), com um card de fã de verdade.
 * Na própria aba, a dona pode tirar uma conquista do perfil (ela continua aqui, apagada, só para
 * ela) e colocar de volta, ou tirar todas as relíquias de uma vez. Os capítulos de um universo (Thor no
 * MCU) não têm card: aparecem dentro do card do universo, completo ou ainda em andamento.
 */
export function ProfileAchievements({
  username,
  name,
  isMe,
  relicsHidden: relicsHiddenProp,
  onRelicsHiddenChange,
}: {
  username: string;
  name: string;
  isMe: boolean;
  relicsHidden?: boolean | null; // só no próprio perfil
  onRelicsHiddenChange?: (hidden: boolean) => void;
}) {
  const achievements = useFetch(username, getUserAchievements);
  const [saving, setSaving] = useState<ProfileAchievement | null>(null);
  const relicsHidden = Boolean(relicsHiddenProp);
  const [savingRelics, setSavingRelics] = useState(false);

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
            Veja todos os filmes de um diretor, de um ator ou de uma franquia para ganhar sua primeira conquista. O quanto
            você já viu aparece na página de cada um.
          </p>
        ) : (
          <p>{name} ainda não tem conquistas.</p>
        )}
      </div>
    );
  }

  // no card de um universo, tirar do perfil tira também os capítulos: senão quem visita veria o card em andamento
  const toggle = async (item: ProfileAchievement) => {
    const previous = items;
    const hidden = !item.hidden;
    const chapters = item.chapters?.map((c) => ({ ...c, hidden }));
    const targets = [...(isUniverseInProgress(item) ? [] : [item.id]), ...(item.chapters ?? []).map((c) => c.id)];
    setSaving(item);
    achievements.setData(items.map((a) => (a === item ? { ...a, hidden, ...(chapters && { chapters }) } : a)));
    try {
      await Promise.all(targets.map((id) => setAchievementHidden(id, hidden)));
    } catch {
      achievements.setData(previous);
    } finally {
      setSaving(null);
    }
  };

  const toggleRelics = async () => {
    const hidden = !relicsHidden;
    setSavingRelics(true);
    onRelicsHiddenChange?.(hidden);
    try {
      await setRelicsHidden(hidden);
    } catch {
      onRelicsHiddenChange?.(!hidden);
    } finally {
      setSavingRelics(false);
    }
  };

  return (
    <>
      {isMe && items.some((a) => isRelic(a.type)) && (
        <RelicsSwitch hidden={relicsHidden} saving={savingRelics} onChange={toggleRelics} />
      )}
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((achievement) =>
          isUniverseInProgress(achievement) || isRelic(achievement.type) ? (
            <RelicCard
              key={achievement.id ?? `universo-${achievement.person.tmdbId}`}
              achievement={achievement}
              offProfile={achievement.hidden || relicsHidden}
              isMe={isMe}
              saving={saving === achievement}
              onToggle={() => toggle(achievement)}
            />
          ) : isSuperfan(achievement.type) ? (
            <SuperfanCard
              key={achievement.id}
              achievement={achievement}
              isMe={isMe}
              saving={saving === achievement}
              onToggle={() => toggle(achievement)}
            />
          ) : (
            <li
              key={achievement.id}
              className={`flex items-center gap-4 p-4 rounded-lg bg-surface ring-1 ${achievement.hidden ? "ring-foreground/5" : "ring-brand-orange/20"}`}
            >
              <SubjectLink
                href={achievementSubjectHref(achievement)}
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
              </SubjectLink>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-[11px] font-bold tracking-[0.15em] uppercase ${achievement.hidden ? "text-brand-slate/60" : "text-brand-orange"}`}
                >
                  {achievement.hidden ? "Fora do perfil" : "Filmografia completa"}
                </p>
                <SubjectLink
                  href={achievementSubjectHref(achievement)}
                  className="mt-0.5 block font-semibold leading-tight truncate hover:text-brand-orange transition-colors"
                >
                  {achievement.person.name}
                </SubjectLink>
                <p className="mt-1 text-xs text-brand-slate">
                  Todos os {achievement.films} filmes · {achievedOn(achievement.achievedAt)}
                </p>
              </div>
              {isMe && (
                <button
                  type="button"
                  onClick={() => toggle(achievement)}
                  disabled={saving === achievement}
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
    </>
  );
}

/**
 * relíquia: a cena da saga como capa, o nome de fã, a referência e a raridade. Na de um universo, os
 * capítulos fechados embaixo; com o universo ainda incompleto, o card fica apagado e sem raridade
 */
export function RelicCard({
  achievement,
  offProfile,
  isMe,
  saving,
  onToggle,
}: {
  achievement: ProfileAchievement;
  offProfile: boolean; // tirada do perfil, sozinha ou com todas as relíquias
  isMe: boolean;
  saving: boolean;
  onToggle: () => void;
}) {
  const { person: franchise, hidden } = achievement;
  const secret = achievement.type === "RELIQUIA_SECRETA";
  const relic = achievementRelic(achievement);
  const tone = RELIC_TONES[relic.tone];
  const href = achievementSubjectHref(achievement);
  const rarity = rarityLabel(achievement.rarity);
  const [tier, share] = rarity?.split(" · ") ?? [];
  const scene = relic.image ? backdropUrl(relic.image.path, "w780") : null;
  const Icon = relic.icon;
  const inProgress = isUniverseInProgress(achievement);
  const chapters = achievement.chapters ?? [];
  const chaptersCount = achievement.chaptersTotal
    ? `${chapters.length} de ${achievement.chaptersTotal}`
    : `${chapters.length} ${chapters.length === 1 ? "capítulo" : "capítulos"}`;
  const criterion = inProgress
    ? `Fechou ${chaptersCount}${achievement.chaptersTotal ? " capítulos" : ""}; a relíquia vem com todos os filmes de ${franchise.name}`
    : relic.criterion;

  return (
    <li
      className={`group relative overflow-hidden rounded-xl bg-surface ring-1 ${offProfile || inProgress ? "ring-foreground/5" : tone.ring}`}
    >
      <div className={`transition-opacity ${offProfile ? "opacity-50" : ""}`}>
        {/* a cena da relíquia como capa; a geral, sem cena, fica com a cor e o ícone */}
        <SubjectLink href={href} title={relic.image?.alt ?? franchise.name} className="relative block aspect-[16/7] overflow-hidden">
          {scene ? (
            <Image
              src={scene}
              alt={relic.image!.alt}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className={`object-cover transition-transform duration-700 group-hover:scale-105 ${offProfile || inProgress ? "grayscale" : ""}`}
              style={{ objectPosition: `${relic.image!.x ?? 50}% ${relic.image!.y ?? 50}%` }}
            />
          ) : (
            <span className={`absolute inset-0 flex items-center justify-center bg-linear-to-br opacity-30 ${tone.medal}`}>
              <Icon size={72} weight="fill" className="text-background/80" />
            </span>
          )}
          <span aria-hidden className="absolute inset-0 bg-linear-to-t from-surface via-surface/30 to-black/30" />
          {tier && (
            <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white backdrop-blur-sm">
              {tier}
            </span>
          )}
        </SubjectLink>
        <div className="px-4 pb-4">
          <p
            className={`text-[10px] font-bold tracking-[0.2em] uppercase ${offProfile || inProgress ? "text-brand-slate/60" : tone.text}`}
          >
            {/* na de era, o nome é o do ator */}
            {offProfile
              ? "Fora do perfil"
              : inProgress
                ? "Em andamento"
                : secret
                  ? "Relíquia secreta"
                  : achievement.type === "ERA_COMPLETA"
                    ? "Relíquia de era"
                    : "Relíquia"}{" "}
            · {franchise.name}
          </p>
          <SubjectLink href={href} className="mt-1 block font-serif text-xl font-semibold leading-tight text-balance hover:underline underline-offset-4">
            {relic.name}
          </SubjectLink>
          <p className="mt-1.5 text-[13px] leading-snug text-foreground/60 line-clamp-2">{relic.description}</p>
          {chapters.length > 0 && (
            <div className="mt-4">
              <p className="flex items-baseline justify-between gap-3 text-[10px] font-bold uppercase tracking-[0.15em] text-brand-slate">
                Capítulos <span className="font-medium normal-case tracking-normal">{chaptersCount}</span>
              </p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {chapters.map((chapter) => (
                  <li key={chapter.id} className="flex items-center gap-2 text-[13px]">
                    <CheckCircleIcon size={14} weight="fill" aria-label="concluído" className={`shrink-0 ${tone.text}`} />
                    <SubjectLink
                      href={chapter.person.slug ? franchiseHref({ slug: chapter.person.slug }) : href}
                      className="min-w-0 flex-1 truncate hover:underline underline-offset-4"
                    >
                      {chapter.person.name}
                    </SubjectLink>
                    <span className="shrink-0 text-[11px] text-brand-slate">{achievedOn(chapter.achievedAt)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-foreground/[0.06] pt-3 text-[11px] text-brand-slate">
            <span className="flex items-center gap-1">
              {inProgress ? "Universo incompleto" : achievedOn(achievement.achievedAt)}
              <RelicCriterion criterion={criterion} label={inProgress ? "Progresso" : undefined} />
            </span>
            {share && <span>{share}</span>}
          </div>
        </div>
      </div>
      {isMe && (
        <button
          type="button"
          onClick={onToggle}
          disabled={saving}
          aria-label={hidden ? "Mostrar no perfil" : "Tirar do perfil"}
          title={hidden ? "Oculta para quem visita. Clique para mostrar no perfil" : "Tirar do perfil"}
          className="absolute right-2.5 top-2.5 p-1.5 rounded-md text-foreground/70 hover:text-foreground hover:bg-foreground/10 transition-colors disabled:opacity-50"
        >
          {hidden ? <EyeSlashIcon size={16} /> : <EyeIcon size={16} />}
        </button>
      )}
    </li>
  );
}

/** o "i" ao lado da data: por que a relíquia foi ganha (no hover, no foco ou no toque) */
function RelicCriterion({ criterion, label = "Por que ganhou" }: { criterion: string; label?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="group/info relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        aria-label={`${label}: ${criterion}`}
        aria-expanded={open}
        className="-m-1 p-1 rounded text-brand-slate/70 hover:text-foreground focus-visible:text-foreground transition-colors"
      >
        <InfoIcon size={13} />
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-56 -translate-x-1/2 rounded-md bg-background px-3 py-2 text-xs leading-snug text-foreground shadow-lg ring-1 ring-foreground/10 transition-opacity group-hover/info:opacity-100 group-focus-within/info:opacity-100 ${open ? "opacity-100" : "opacity-0"}`}
      >
        <span className="block text-[10px] font-bold uppercase tracking-[0.15em] text-brand-slate">{label}</span>
        <span className="mt-0.5 block">{criterion}.</span>
      </span>
    </span>
  );
}

/** a opção da dona: tirar todas as relíquias do perfil de uma vez (as novas também) */
export function RelicsSwitch({ hidden, saving, onChange }: { hidden: boolean; saving: boolean; onChange: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4 rounded-lg bg-surface px-4 py-3 ring-1 ring-foreground/[0.06]">
      <div className="min-w-0">
        <p className="text-sm font-medium">Relíquias no perfil</p>
        <p className="mt-0.5 text-xs text-brand-slate">
          {hidden
            ? "Só você vê suas relíquias, inclusive as que ainda vai ganhar."
            : "As conquistas de franquia aparecem para quem visita seu perfil."}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={!hidden}
        aria-label="Mostrar relíquias no perfil"
        onClick={onChange}
        disabled={saving}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${hidden ? "bg-foreground/15" : "bg-brand-orange"}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-background shadow transition-transform ${hidden ? "" : "translate-x-5"}`}
        />
      </button>
    </div>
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
  const href = achievementSubjectHref(achievement);
  const line = fanLine(achievement);

  return (
    <li
      className={`relative sm:col-span-2 lg:col-span-3 overflow-hidden rounded-xl ring-1 bg-gradient-to-br from-amber-300/15 via-surface to-surface ${hidden ? "ring-foreground/5" : "ring-amber-300/40"}`}
    >
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-amber-300/10 blur-3xl" />
      <div
        className={`relative flex flex-col items-center gap-5 p-5 text-center sm:flex-row sm:items-center sm:p-6 sm:text-left ${hidden ? "opacity-50" : ""}`}
      >
        <SubjectLink href={href} className="relative shrink-0">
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
        </SubjectLink>

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-300">
            {hidden ? "Fora do perfil" : "Certificado de maior fã"}
          </p>
          <SubjectLink href={href} className="mt-1 block truncate text-2xl font-bold hover:text-amber-300 transition-colors">
            {person.name}
          </SubjectLink>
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

/** o link para o assunto da conquista; sem endereço (pessoa sem slug e sem id), o mesmo conteúdo, sem link */
function SubjectLink({ href, className, title, children }: { href: string | null; className?: string; title?: string; children: ReactNode }) {
  return href ? (
    <Link href={href} className={className} title={title}>
      {children}
    </Link>
  ) : (
    <span className={className} title={title}>
      {children}
    </span>
  );
}

/** "21 nov. 2026" */
function achievedOn(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
}
