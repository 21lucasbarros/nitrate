"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CircleNotchIcon, MagnifyingGlassIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useFetch } from "@/lib/hooks/use-fetch";
import { searchAll } from "@/lib/services/search-service";
import { getMovieByTmdbId } from "@/lib/services/movie-service";
import { addToWatchlist } from "@/lib/services/watchlist-service";
import { addSeriesToWatchlist, getSeriesByTmdbId } from "@/lib/services/series-service";
import type { WatchlistItem } from "@/lib/types/review";
import type { SeriesWatchlistItem } from "@/types/series";
import { relationLabel, resultDetails, type SearchGroup, type SearchRelation } from "@/types/search";
import { MovieThumb } from "./ui/movie-thumb";

const MIN_QUERY = 2;
const DEBOUNCE_MS = 300;
const MAX_RESULTS = 10;
const LISTBOX_ID = "watchlist-quick-add-results";
const optionId = (index: number) => `watchlist-quick-add-option-${index}`;

interface Candidate {
  id: number | null;
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
  alsoKnownAs?: string | null;
  related: SearchRelation | null;
}

function extractCandidates(groups: SearchGroup[] | undefined, kind: "movies" | "series"): Candidate[] {
  if (!groups) return [];
  if (kind === "series") {
    const group = groups.find((g) => g.type === "SERIES");
    if (!group || group.type !== "SERIES") return [];
    return group.results.slice(0, MAX_RESULTS).map(({ item, related }) => ({
      id: item.id,
      tmdbId: item.tmdbId,
      title: item.name,
      year: item.firstAirYear,
      posterPath: item.posterPath,
      alsoKnownAs: item.alsoKnownAs,
      related,
    }));
  }
  const group = groups.find((g) => g.type === "MOVIE");
  if (!group || group.type !== "MOVIE") return [];
  return group.results.slice(0, MAX_RESULTS).map(({ item, related }) => ({
    id: item.id,
    tmdbId: item.tmdbId,
    title: item.title,
    year: item.releaseYear,
    posterPath: item.posterPath,
    alsoKnownAs: item.alsoKnownAs,
    related,
  }));
}

/**
 * Busca compacta dentro da aba Watchlist para adicionar filmes ou séries sem sair da página.
 * Reutiliza a busca global (`/search?q=...&limit=20`) para manter a mesma relevância, busca sem acentos
 * e títulos em outros idiomas, filtrando pelo tipo da aba aberta.
 */
export function WatchlistQuickAdd({
  kind,
  existingIds,
  existingTmdbIds,
  onAddedMovie,
  onAddedSeries,
  className = "",
}: {
  kind: "movies" | "series";
  existingIds: Set<number>;
  existingTmdbIds: Set<number>;
  onAddedMovie: (item: WatchlistItem, tmdbId: number) => void;
  onAddedSeries: (item: SeriesWatchlistItem) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<{ query: string; index: number } | null>(null);
  const [addingIds, setAddingIds] = useState<Set<number>>(() => new Set());
  const [addError, setAddError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isSeries = kind === "series";
  const typed = query.trim();
  const debounced = useDebouncedValue(typed, DEBOUNCE_MS);
  const searchKey = open && debounced.length >= MIN_QUERY ? debounced : null;
  const results = useFetch(searchKey, searchAll);

  // clicar fora fecha o painel sem apagar o que a pessoa digitou
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setActive(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // "/" foca o campo de qualquer lugar da página, menos quando a pessoa já está digitando em outro
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const candidates = extractCandidates(results.data?.groups, kind);
  const pending = open && typed.length >= MIN_QUERY && (debounced !== typed || results.loading);
  // como na busca do header: enquanto busca, só a lupa do campo gira; a lista aparece quando a busca termina
  const showPopover = open && typed.length >= MIN_QUERY && (candidates.length > 0 || !pending);
  const failed = !pending && candidates.length === 0 && results.error !== undefined;
  const empty = !pending && candidates.length === 0 && !failed;
  const activeIndex = active?.query === typed && active.index < candidates.length ? active.index : -1;

  const isInWatchlist = (candidate: Candidate) =>
    (candidate.id !== null && existingIds.has(candidate.id)) || existingTmdbIds.has(candidate.tmdbId);

  const handleAdd = async (candidate: Candidate) => {
    if (isInWatchlist(candidate) || addingIds.has(candidate.tmdbId)) return;
    setAddError(null);
    setAddingIds((prev) => {
      const next = new Set(prev);
      next.add(candidate.tmdbId);
      return next;
    });
    try {
      if (isSeries) {
        const series = await getSeriesByTmdbId(candidate.tmdbId);
        await addSeriesToWatchlist(series.id);
        onAddedSeries({ series, addedAt: new Date().toISOString() });
      } else {
        const movieId = candidate.id ?? (await getMovieByTmdbId(candidate.tmdbId)).id;
        const created = await addToWatchlist(movieId);
        onAddedMovie(created, candidate.tmdbId);
      }
    } catch {
      setAddError(`Não foi possível adicionar “${candidate.title}” agora. Tente novamente.`);
    } finally {
      setAddingIds((prev) => {
        const next = new Set(prev);
        next.delete(candidate.tmdbId);
        return next;
      });
    }
  };

  const move = (step: number) => {
    if (candidates.length === 0) return;
    const next =
      activeIndex === -1
        ? step > 0
          ? 0
          : candidates.length - 1
        : (activeIndex + step + candidates.length) % candidates.length;
    setActive({ query: typed, index: next });
    document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
  };

  const clear = () => {
    setQuery("");
    setAddError(null);
    setOpen(false);
    setActive(null);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* só uma linha embaixo, como o sublinhado das abas do perfil; fica laranja no foco */}
      <div className="group/field flex items-center h-9 gap-2.5 border-b border-foreground/10 hover:border-foreground/25 focus-within:border-brand-orange focus-within:hover:border-brand-orange transition-colors">
        {pending ? (
          <CircleNotchIcon size={16} className="shrink-0 text-brand-slate animate-spin" />
        ) : (
          <MagnifyingGlassIcon size={16} className="shrink-0 text-brand-slate group-focus-within/field:text-foreground transition-colors" />
        )}
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setAddError(null);
            if (next.trim().length > 0) setOpen(true);
          }}
          onFocus={() => {
            if (typed.length >= MIN_QUERY) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              if (!open && !query) return;
              e.preventDefault();
              e.stopPropagation();
              // o primeiro Esc fecha o painel, o segundo limpa o campo
              if (open) {
                setOpen(false);
                setActive(null);
              } else {
                clear();
              }
            } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              if (!showPopover || candidates.length === 0) return;
              e.preventDefault();
              move(e.key === "ArrowDown" ? 1 : -1);
            } else if (e.key === "Enter" && showPopover && activeIndex >= 0) {
              e.preventDefault();
              void handleAdd(candidates[activeIndex]);
            }
          }}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showPopover}
          aria-controls={LISTBOX_ID}
          aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
          aria-keyshortcuts="/"
          aria-label={isSeries ? "Buscar série para adicionar à watchlist" : "Buscar filme para adicionar à watchlist"}
          placeholder={isSeries ? "Buscar série para adicionar…" : "Buscar filme para adicionar…"}
          className="min-w-0 flex-1 h-full bg-transparent text-sm text-foreground placeholder:text-brand-slate/60 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              clear();
              inputRef.current?.focus();
            }}
            aria-label="Limpar busca"
            className="shrink-0 p-1 rounded-full text-brand-slate hover:text-foreground hover:bg-foreground/5 transition-colors"
          >
            <XIcon size={13} weight="bold" />
          </button>
        ) : (
          <kbd
            aria-hidden="true"
            className="shrink-0 grid place-items-center size-5 font-sans text-[11px] rounded bg-foreground/5 ring-1 ring-foreground/10 text-brand-slate/70 group-focus-within/field:opacity-0 transition-opacity"
          >
            /
          </kbd>
        )}
      </div>

      {/* o mesmo painel da busca do header: rótulo da seção, pôster pequeno, título e a linha de baixo */}
      {showPopover && (
        <div className="absolute inset-x-0 sm:left-0 sm:right-auto sm:w-[380px] max-w-[calc(100vw-3rem)] top-full mt-2 z-30 max-h-[70vh] overflow-y-auto rounded-md bg-surface ring-1 ring-foreground/10 shadow-2xl shadow-black/60 py-2">
          {addError && (
            <p role="alert" className="mx-2 mb-1 px-2.5 py-2 rounded bg-brand-crimson/10 text-xs text-brand-crimson">
              {addError}
            </p>
          )}

          {failed ? (
            <p role="alert" className="px-4 py-3 text-sm text-brand-slate">
              Não foi possível buscar agora. Tente de novo em instantes.
            </p>
          ) : empty ? (
            <p className="px-4 py-3 text-sm text-brand-slate">Nada encontrado para “{typed}”.</p>
          ) : (
            <div id={LISTBOX_ID} role="listbox" aria-label={isSeries ? "Séries encontradas" : "Filmes encontrados"}>
              <p aria-hidden="true" className="px-4 pt-2 pb-1 text-[11px] uppercase tracking-[0.14em] text-brand-slate/70">
                {isSeries ? "Séries" : "Filmes"}
              </p>
              {candidates.map((candidate, index) => {
                const already = isInWatchlist(candidate);
                const busy = addingIds.has(candidate.tmdbId);
                const details = [
                  resultDetails(candidate.year, candidate.alsoKnownAs),
                  candidate.related ? relationLabel(candidate.related) : null,
                ]
                  .filter(Boolean)
                  .join(" · ");
                const highlighted = index === activeIndex;

                return (
                  <button
                    key={candidate.tmdbId}
                    id={optionId(index)}
                    type="button"
                    role="option"
                    aria-selected={highlighted}
                    aria-disabled={already || busy}
                    disabled={already || busy}
                    onMouseEnter={() => setActive({ query: typed, index })}
                    onClick={() => void handleAdd(candidate)}
                    className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-3 px-2 py-1.5 rounded text-left transition-colors ${
                      highlighted && !already ? "bg-surface-strong" : ""
                    } ${already ? "cursor-default" : ""}`}
                  >
                    <MovieThumb title={candidate.title} posterPath={candidate.posterPath} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm truncate">{candidate.title}</span>
                      {details && <span className="block text-xs text-brand-slate truncate">{details}</span>}
                    </span>
                    {already ? (
                      <span className="shrink-0 inline-flex items-center gap-1 text-xs text-brand-emerald">
                        <CheckIcon size={12} weight="bold" />
                        Na watchlist
                      </span>
                    ) : busy ? (
                      <CircleNotchIcon size={14} className="shrink-0 text-brand-slate animate-spin" aria-label="Adicionando" />
                    ) : (
                      <span className={`shrink-0 inline-flex items-center gap-1 text-xs transition-colors ${highlighted ? "text-brand-orange" : "text-brand-slate/60"}`}>
                        <PlusIcon size={12} weight="bold" />
                        Adicionar
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
