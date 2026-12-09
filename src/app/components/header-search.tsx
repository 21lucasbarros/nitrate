"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilmSlateIcon, MagnifyingGlassIcon, StackIcon, TagIcon, TelevisionIcon } from "@phosphor-icons/react";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useFetch } from "@/lib/hooks/use-fetch";
import { useIsApple } from "@/lib/hooks/use-is-apple";
import { search } from "@/lib/services/search-service";
import { searchUsers } from "@/lib/services/user-service";
import { franchiseMeta } from "@/types/franchise";
import { departmentLabel } from "@/types/person";
import { genreCounts, relationLabel, resultDetails, SEARCH_GROUP_LABELS, type SearchGroup, type SearchRelation, type SearchType } from "@/types/search";
import { franchiseHref } from "@/utils/franchise-link";
import { genreHref } from "@/utils/genre-link";
import { movieHref } from "@/utils/movie-link";
import { seriesHref } from "@/utils/series-link";
import { posterUrl } from "@/utils/poster";
import { Avatar } from "./ui/avatar";
import { PersonPhoto } from "./ui/person-photo";
import { SearchInput } from "./ui/search-input";
import { personHref } from "@/utils/person-link";

const MIN_QUERY = 2;
const DEBOUNCE_MS = 300;
// quantos de cada grupo cabem no painel; a ordem dos grupos vem do backend, pela relevância
const MAX_RESULTS: Record<SearchType, number> = { FRANCHISE: 2, MOVIE: 5, SERIES: 3, PERSON: 3, GENRE: 2 };
const MAX_USERS = 3;

const OPEN_EVENT = "nitrate:abrir-busca";
const LISTBOX_ID = "busca-header-resultados";
const optionId = (index: number) => `busca-header-opcao-${index}`;

/** abre a busca do header de qualquer lugar (ex.: /buscar sem nada buscado, "Buscar pessoas" de /amigos) */
export function openHeaderSearch(query = "") {
  window.dispatchEvent(new CustomEvent<string>(OPEN_EVENT, { detail: query }));
}

/** uma linha do painel: aonde leva e o que mostra */
interface Option {
  key: string;
  href: string;
  content: React.ReactNode;
}

interface Section {
  label: string;
  options: Option[];
}

/**
 * Busca do header: abre um campo com sugestões da busca global (franquias, filmes, séries, pessoas e
 * gêneros, agrupados e na ordem de relevância do backend) e os perfis do Nitrate. As setas percorrem
 * as sugestões e o Enter abre a escolhida; sem nenhuma escolhida, leva para a busca completa em /buscar.
 * No celular fechada é só a lupa, e aberta cobre o header inteiro.
 */
export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // a sugestão escolhida pelas setas, presa ao termo: um termo novo começa sem nenhuma
  const [active, setActive] = useState<{ query: string; index: number } | null>(null);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const isApple = useIsApple();

  const debounced = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  const key = open && debounced.length >= MIN_QUERY ? debounced : null;
  const results = useFetch(key, search);
  const users = useFetch(key, searchUsers);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(null);
  };

  // clicar fora fecha
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
        setActive(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // ⌘K / Ctrl+K (ou "/" fora de um campo de texto) abre a busca de qualquer página
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = (e: Event) => {
      setQuery((e as CustomEvent<string>).detail ?? "");
      setOpen(true);
    };
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  if (!open) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buscar filmes, séries, pessoas e perfis"
          className="lg:hidden p-2 -mx-1 text-brand-slate hover:text-foreground transition-colors"
        >
          <MagnifyingGlassIcon size={20} />
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buscar filmes, séries, pessoas e perfis"
          aria-keyshortcuts={isApple === null ? "Meta+K Control+K" : isApple ? "Meta+K" : "Control+K"}
          className="hidden lg:flex items-center gap-2 w-64 h-9 px-3 rounded-md bg-surface/60 ring-1 ring-foreground/10 text-sm text-brand-slate/80 hover:text-foreground hover:ring-foreground/20 transition-colors"
        >
          <MagnifyingGlassIcon size={16} className="shrink-0" />
          <span className="flex-1 text-left truncate">Buscar filmes, séries…</span>
          {/* o atalho do sistema da pessoa; só aparece depois de hidratar, para o HTML do servidor bater */}
          {isApple !== null && (
            <kbd className="shrink-0 font-sans text-[11px] px-1.5 py-0.5 rounded bg-foreground/5 ring-1 ring-foreground/10 text-brand-slate/70">
              {isApple ? "⌘K" : "Ctrl K"}
            </kbd>
          )}
        </button>
      </>
    );
  }

  const typed = query.trim();
  const pending = typed.length >= MIN_QUERY && (debounced !== typed || results.loading || users.loading);
  const allHref = `/buscar?q=${encodeURIComponent(typed)}`;

  // cada busca é independente: os perfis aparecem mesmo se a global falhar, e o contrário
  const sections: Section[] = (results.data?.groups ?? []).map(groupSection);
  const userResults = (users.data ?? []).slice(0, MAX_USERS);
  if (userResults.length > 0) {
    sections.push({
      label: "Perfis",
      options: userResults.map((user) => ({
        key: `user-${user.username}`,
        href: `/u/${user.username}`,
        content: (
          <>
            <Avatar name={user.name} username={user.username} avatar={user.avatar} size="sm" />
            <ResultText title={user.name} subtitle={`@${user.username}`} />
          </>
        ),
      })),
    });
  }
  const hasResults = sections.length > 0;
  const failed = !pending && !hasResults && results.error !== undefined;
  const nothing = !pending && !hasResults;

  // as sugestões e o "Ver todos" numa lista só, na ordem em que aparecem, para as setas
  const options = hasResults ? [...sections.flatMap((s) => s.options), { key: "all", href: allHref, content: null }] : [];
  const allIndex = options.length - 1;
  // onde cada seção começa nessa lista
  const starts = sections.map((_, i) => sections.slice(0, i).reduce((total, s) => total + s.options.length, 0));
  const activeIndex = active?.query === typed && active.index < options.length ? active.index : -1;

  const go = (href: string) => {
    router.push(href);
    close();
  };

  const move = (step: number) => {
    if (options.length === 0) return;
    // de nenhuma, a seta para baixo vai para a primeira e a para cima para a última
    const next = activeIndex === -1 ? (step > 0 ? 0 : options.length - 1) : (activeIndex + step + options.length) % options.length;
    setActive({ query: typed, index: next });
    document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
  };

  return (
    // no celular cobre o header inteiro (o header tem backdrop-blur, então o fixed é relativo a ele)
    <div
      ref={ref}
      className="max-lg:fixed max-lg:inset-x-0 max-lg:top-0 max-lg:z-10 max-lg:h-16 max-lg:px-4 max-lg:flex max-lg:items-center max-lg:gap-3 max-lg:bg-background lg:relative"
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.length < MIN_QUERY) return;
          go(activeIndex >= 0 ? options[activeIndex].href : allHref);
        }}
        className="flex-1 lg:w-64"
      >
        <SearchInput
          autoFocus
          size="sm"
          value={query}
          onChange={setQuery}
          pending={pending}
          label="Buscar filmes, séries, pessoas e perfis"
          placeholder="Filmes, séries, pessoas e perfis"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
            } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              move(e.key === "ArrowDown" ? 1 : -1);
            }
          }}
          onClear={close}
          clearLabel="Fechar busca"
          inputProps={{
            role: "combobox",
            "aria-autocomplete": "list",
            "aria-expanded": hasResults,
            "aria-controls": LISTBOX_ID,
            "aria-activedescendant": activeIndex >= 0 ? optionId(activeIndex) : undefined,
          }}
        />
      </form>
      <button type="button" onClick={close} className="lg:hidden shrink-0 text-sm text-brand-slate hover:text-foreground">
        Cancelar
      </button>

      {typed.length >= MIN_QUERY && (hasResults || nothing) && (
        <div className="absolute max-lg:inset-x-4 lg:right-0 top-full mt-2 lg:w-[380px] max-h-[70vh] overflow-y-auto rounded-md bg-surface ring-1 ring-foreground/10 shadow-2xl shadow-black/60 py-2">
          {nothing ? (
            <p className="px-4 py-3 text-sm text-brand-slate">
              {failed ? "Não foi possível buscar agora. Tente de novo em instantes." : `Nada encontrado para “${typed}”.`}
            </p>
          ) : (
            <div id={LISTBOX_ID} role="listbox" aria-label="Sugestões">
              {sections.map((section, s) => (
                <div key={section.label} role="group" aria-label={section.label} className="pb-1">
                  <p aria-hidden="true" className="px-4 pt-2 pb-1 text-[11px] uppercase tracking-[0.14em] text-brand-slate/70">
                    {section.label}
                  </p>
                  {section.options.map((option, o) => {
                    const i = starts[s] + o;
                    return (
                      <ResultLink
                        key={option.key}
                        id={optionId(i)}
                        href={option.href}
                        active={i === activeIndex}
                        onHover={() => setActive({ query: typed, index: i })}
                        onClick={close}
                      >
                        {option.content}
                      </ResultLink>
                    );
                  })}
                </div>
              ))}

              <Link
                id={optionId(allIndex)}
                href={allHref}
                role="option"
                aria-selected={allIndex === activeIndex}
                onClick={close}
                onMouseEnter={() => setActive({ query: typed, index: allIndex })}
                className={`mt-1 mx-2 flex items-center justify-between px-2 py-2 rounded text-sm border-t border-foreground/5 transition-colors ${allIndex === activeIndex ? "bg-surface-strong text-foreground" : "text-brand-slate"}`}
              >
                Ver todos os resultados
                <kbd className="font-sans text-[11px] text-brand-slate/60">Enter</kbd>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** um grupo da busca global como seção do painel, com o visual de cada tipo */
function groupSection(group: SearchGroup): Section {
  const label = SEARCH_GROUP_LABELS[group.type];
  switch (group.type) {
    case "FRANCHISE":
      return {
        label,
        options: group.results.slice(0, MAX_RESULTS.FRANCHISE).map(({ item, related }) => ({
          key: `franchise-${item.slug}`,
          href: franchiseHref(item),
          content: (
            <>
              <ResultPoster posterPath={item.posterPath} icon={<StackIcon size={14} />} stacked />
              <ResultText title={item.name} subtitle={franchiseMeta(item, "Franquia")} related={related} />
            </>
          ),
        })),
      };
    case "MOVIE":
      return {
        label,
        options: group.results.slice(0, MAX_RESULTS.MOVIE).map(({ item, related }) => ({
          key: `movie-${item.tmdbId}`,
          href: movieHref(item),
          content: (
            <>
              <ResultPoster posterPath={item.posterPath} icon={<FilmSlateIcon size={14} />} />
              <ResultText title={item.title} subtitle={resultDetails(item.releaseYear, item.alsoKnownAs) || null} related={related} />
            </>
          ),
        })),
      };
    case "SERIES":
      return {
        label,
        options: group.results.slice(0, MAX_RESULTS.SERIES).map(({ item, related }) => ({
          key: `series-${item.tmdbId}`,
          href: seriesHref(item),
          content: (
            <>
              <ResultPoster posterPath={item.posterPath} icon={<TelevisionIcon size={14} />} />
              <ResultText title={item.name} subtitle={["Série", resultDetails(item.firstAirYear, item.alsoKnownAs)].filter(Boolean).join(" · ")} related={related} />
            </>
          ),
        })),
      };
    case "PERSON":
      return {
        label,
        options: group.results.slice(0, MAX_RESULTS.PERSON).map(({ item }) => ({
          key: `person-${item.tmdbId}`,
          href: personHref(item),
          content: (
            <>
              <PersonPhoto name={item.name} profilePath={item.profilePath} sizes="32px" className="w-8 shrink-0" />
              <ResultText title={item.name} subtitle={[departmentLabel(item.department), ...item.knownFor].filter(Boolean).join(" · ")} />
            </>
          ),
        })),
      };
    case "GENRE":
      return {
        label,
        options: group.results.slice(0, MAX_RESULTS.GENRE).map(({ item }) => ({
          key: `genre-${item.name}`,
          href: genreHref(item),
          content: (
            <>
              <span className="flex w-8 h-8 shrink-0 items-center justify-center rounded-full bg-brand-orange/10 text-brand-orange ring-1 ring-brand-orange/20">
                <TagIcon size={15} />
              </span>
              <ResultText title={item.name} subtitle={["Gênero", genreCounts(item)].filter(Boolean).join(" · ")} />
            </>
          ),
        })),
      };
  }
}

/** título e a linha de baixo; um resultado que veio por relação diz de onde ("Direção de Christopher Nolan") */
function ResultText({ title, subtitle, related }: { title: string; subtitle: string | null; related?: SearchRelation | null }) {
  const details = [subtitle, related ? relationLabel(related) : null].filter(Boolean).join(" · ");
  return (
    <span className="min-w-0">
      <span className="block text-sm truncate">{title}</span>
      {details && <span className="block text-xs text-brand-slate truncate">{details}</span>}
    </span>
  );
}

function ResultLink({ id, href, active, onHover, onClick, children }: {
  id: string;
  href: string;
  active: boolean;
  onHover: () => void;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      id={id}
      href={href}
      role="option"
      aria-selected={active}
      onClick={onClick}
      onMouseEnter={onHover}
      className={`mx-2 flex items-center gap-3 px-2 py-1.5 rounded transition-colors ${active ? "bg-surface-strong" : ""}`}
    >
      {children}
    </Link>
  );
}

/** o pôster pequeno; `stacked` (franquia) põe outro por trás, como uma pilha de filmes */
function ResultPoster({ posterPath, icon, stacked = false }: { posterPath: string | null; icon: React.ReactNode; stacked?: boolean }) {
  const poster = posterUrl(posterPath, "w185");
  return (
    <span className="relative w-8 h-12 shrink-0">
      {stacked && <span aria-hidden="true" className="absolute inset-0 translate-x-1 -translate-y-1 rounded-sm bg-foreground/10 ring-1 ring-foreground/10" />}
      <span className="absolute inset-0 overflow-hidden rounded-sm bg-foreground/5 ring-1 ring-black/20">
        {poster ? (
          <Image src={poster} alt="" fill sizes="32px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-foreground/25">{icon}</span>
        )}
      </span>
    </span>
  );
}
