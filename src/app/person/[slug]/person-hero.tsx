"use client";

import Image from "next/image";
import Link from "next/link";

import { PersonPhoto } from "@/app/components/ui/person-photo";
import type { PersonDetail } from "@/types/person";
import { shortDate } from "@/utils/format";
import { movieHref } from "@/utils/movie-link";
import { profileUrl, sceneImage } from "@/utils/poster";
import type { PersonScene } from "./known-for";

export interface HeroStat {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  href?: string;
  title?: string;
}

export interface HeroProps {
  person: PersonDetail;
  eyebrow: string | null;
  stats: HeroStat[];
  scene: PersonScene | null;
}

const CONTAINER = "px-6 md:px-12 xl:px-24 max-w-[1400px] mx-auto";

/** idade hoje a partir de "yyyy-mm-dd" */
function age(birthday: string): number {
  const [year, month, day] = birthday.split("-").map(Number);
  const now = new Date();
  const hadBirthday = now.getMonth() + 1 > month || (now.getMonth() + 1 === month && now.getDate() >= day);
  return now.getFullYear() - year - (hadBirthday ? 0 : 1);
}

/** "64 anos" ou "1943–2024"; a data inteira fica no title */
function lifeSpan(person: PersonDetail): { text: string; title: string } | null {
  if (!person.birthday) return null;
  if (person.deathday) {
    return {
      text: `${person.birthday.slice(0, 4)}–${person.deathday.slice(0, 4)}`,
      title: `${shortDate(person.birthday)} – ${shortDate(person.deathday)}`,
    };
  }
  return { text: `${age(person.birthday)} anos`, title: `Nascimento: ${shortDate(person.birthday)}` };
}

/* ------------------------------------------------------------------ */
/* peças comuns                                                       */
/* ------------------------------------------------------------------ */

/** a cena, parada e enquadrada como o fundo da página do filme */
function Scene({ scene, sizes }: { scene: PersonScene; sizes: string }) {
  const image = sceneImage(scene.path, "page");
  return (
    <Image
      src={image.src!}
      alt=""
      fill
      priority
      sizes={sizes}
      quality={image.quality}
      className="object-cover object-[center_25%]"
    />
  );
}

/** "Cena de Me Chame Pelo Seu Nome, 2017", levando ao filme */
function SceneCaption({ scene, className = "" }: { scene: PersonScene | null; className?: string }) {
  if (!scene) return null;
  return (
    <p className={`text-xs text-foreground/60 truncate ${className}`}>
      Cena de{" "}
      <Link href={movieHref(scene.credit)} className="text-foreground/85 hover:text-brand-orange transition-colors">
        {scene.credit.title}
      </Link>
      {scene.credit.releaseYear && <>, {scene.credit.releaseYear}</>}
    </p>
  );
}

/** tudo numa linha: ofício, idade, filmes, média, quanto você viu */
function MetaLine({ person, eyebrow, stats, className = "" }: Omit<HeroProps, "scene"> & { className?: string }) {
  const life = lifeSpan(person);
  const items: React.ReactNode[] = [];
  if (eyebrow) items.push(<span key="role" className="text-brand-orange font-medium">{eyebrow}</span>);
  if (life) items.push(<span key="life" title={life.title}>{life.text}</span>);
  for (const stat of stats) {
    const content = (
      <span className="inline-flex items-center gap-1.5">
        {stat.icon}
        <span className="text-foreground font-medium tabular-nums">{stat.value}</span>
        {stat.label}
      </span>
    );
    items.push(
      stat.href ? (
        <Link key={stat.label} href={stat.href} title={stat.title} className="hover:text-foreground transition-colors">
          {content}
        </Link>
      ) : (
        <span key={stat.label} title={stat.title}>{content}</span>
      ),
    );
  }
  return (
    <p className={`flex flex-wrap items-center gap-x-3.5 sm:gap-x-2.5 gap-y-1 text-sm text-brand-slate ${className}`}>
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-2.5">
          {i > 0 && <span aria-hidden="true" className="hidden sm:inline text-foreground/20">·</span>}
          {item}
        </span>
      ))}
    </p>
  );
}

// a biografia é um resumo, não a página da Wikipédia: o TMDB às vezes traz parágrafos de prêmios e fofoca
const BIO_MAX = 280;

/** as primeiras frases do primeiro parágrafo, até BIO_MAX; sem frase que caiba, corta na palavra */
function bioSummary(text: string | null): string | null {
  const first = text?.trim().split(/\n\s*\n/)[0].replace(/\s+/g, " ");
  if (!first) return null;
  if (first.length <= BIO_MAX) return first;
  const sentences = first.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [];
  let summary = "";
  for (const sentence of sentences) {
    if ((summary + sentence).length > BIO_MAX) break;
    summary += sentence;
  }
  if (summary.trim()) return summary.trim();
  return `${first.slice(0, BIO_MAX).replace(/\s+\S*$/, "")}…`;
}

/** um resumo de poucas linhas, sem "ler mais"; sem biografia, não ocupa nada */
function ShortBio({ text, className = "" }: { text: string | null; className?: string }) {
  const summary = bioSummary(text);
  if (!summary) return null;
  return <p className={`max-w-3xl text-[15px] leading-relaxed text-foreground/70 ${className}`}>{summary}</p>;
}

/** sem cena (nenhum filme dela com fundo no TMDB), a própria foto, borrada, faz o papel */
function PhotoWash({ person }: { person: PersonDetail }) {
  const photo = profileUrl(person.profilePath, "h632");
  if (!photo) return <div className="absolute inset-0 bg-surface" />;
  return <Image src={photo} alt="" fill sizes="20vw" className="object-cover scale-125 blur-3xl opacity-40" />;
}

/* ------------------------------------------------------------------ */
/* o topo: a cena do filme que marca a carreira, em tela cheia                    */
/* ------------------------------------------------------------------ */

export function PersonHero({ person, eyebrow, stats, scene }: HeroProps) {
  return (
    <>
      <section className="relative isolate overflow-hidden h-[72vh] min-h-[520px] max-h-[760px] bg-brand-charcoal">
        <div className="absolute inset-0 -z-10">
          {scene ? <Scene scene={scene} sizes="100vw" /> : <PhotoWash person={person} />}
          {/* como no filme: desbota para o fundo embaixo e nas laterais, escurecendo onde entra o texto */}
          <div className="absolute inset-0 bg-linear-to-t from-background from-10% via-background/60 via-50% to-background/10" />
          <div className="absolute inset-0 bg-linear-to-r from-background via-transparent to-background opacity-80" />
          <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-background/60 to-transparent" />
        </div>

        {/* a legenda da cena vai para a direita só quando sobra espaço; antes, fica embaixo do nome */}
        <div className={`${CONTAINER} h-full flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 justify-end pb-10`}>
          <div className="flex items-end gap-5 md:gap-7 min-w-0">
            <PersonPhoto
              name={person.name}
              profilePath={person.profilePath}
              size="h632"
              sizes="144px"
              shape="portrait"
              className="w-24 md:w-36 shrink-0 shadow-2xl shadow-black/60 ring-foreground/20"
            />
            <div className="min-w-0 pb-1">
              <h1 className="text-4xl sm:text-6xl md:text-7xl font-semibold tracking-tighter leading-[0.92] text-balance text-shadow-lg text-shadow-black/40">
                {person.name}
              </h1>
              <MetaLine person={person} eyebrow={eyebrow} stats={stats} className="mt-4 text-foreground/75" />
            </div>
          </div>
          <SceneCaption scene={scene} className="lg:pb-1.5 lg:max-w-xs shrink-0" />
        </div>
      </section>
      <div className={CONTAINER}>
        <ShortBio text={person.biography} className="pt-6" />
      </div>
    </>
  );
}
