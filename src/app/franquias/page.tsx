"use client";

import { useMemo, useState } from "react";
import Header from "@/app/components/header";
import { MovieGrid, type MovieGridItem } from "@/app/components/movie-grid";
import { SearchInput } from "@/app/components/ui/search-input";
import { SectionHeading } from "@/app/components/ui/section-heading";
import { cachedFetcher } from "@/lib/cache";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getFranchiseCatalog, searchFranchises } from "@/lib/services/franchise-service";
import {
  FRANCHISE_CATEGORIES,
  franchiseYears,
  type FranchiseCategory,
  type FranchiseSummary,
} from "@/types/franchise";
import { franchiseHref } from "@/utils/franchise-link";

// o catálogo muda com o código do backend: uma busca por visita basta
const fetchCatalog = cachedFetcher(() => getFranchiseCatalog(), 30 * 60 * 1000);

const MIN_QUERY = 2;
const DEBOUNCE_MS = 300;
const SEARCH_LIMIT = 20;

function fetchFranchiseSearch(key: string): Promise<FranchiseSummary[]> {
  const sep = key.indexOf("|");
  const category = key.slice(0, sep) as FranchiseCategory | "";
  const query = key.slice(sep + 1);
  return searchFranchises(query, { limit: SEARCH_LIMIT, category: category || null });
}

export default function FranchisesPage() {
  const catalog = useFetch("catalog", fetchCatalog);
  const [category, setCategory] = useState<FranchiseCategory | null>(null);
  const [query, setQuery] = useState("");

  const typed = query.trim();
  const debounced = useDebouncedValue(typed, DEBOUNCE_MS);
  const searching = typed.length >= MIN_QUERY;
  const searchKey = searching && debounced.length >= MIN_QUERY ? `${category ?? ""}|${debounced}` : null;
  const searchResults = useFetch(searchKey, fetchFranchiseSearch);
  const searchPending = searching && (debounced !== typed || searchResults.loading);

  // no catálogo completo (sem busca), as sagas ficam dentro das franquias delas (a trilogia de Nolan, na página de Batman)
  const sections = useMemo(() => {
    const visible = (catalog.data ?? []).filter((f) => f.type !== "SAGA");
    return FRANCHISE_CATEGORIES.filter((c) => category === null || c.value === category)
      .map((c) => ({
        ...c,
        // os universos abrem a seção
        items: visible.filter((f) => f.category === c.value).sort((a, b) => Number(b.type === "UNIVERSO") - Number(a.type === "UNIVERSO")),
      }))
      .filter((s) => s.items.length > 0);
  }, [catalog.data, category]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      <main className="pt-28 sm:pt-32 pb-24 px-6 md:px-12 xl:px-24 max-w-[1400px] mx-auto">
        <div className="mb-10">
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">Catálogo</span>
          <h1 className="text-4xl sm:text-5xl font-medium tracking-tight mt-2">Franquias.</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-foreground/70">
            As sagas que marcaram o cinema, com todos os filmes de cada uma, os universos compartilhados e os spin-offs.
          </p>
        </div>

        <div className="mb-12 flex flex-col lg:flex-row lg:items-center gap-4 lg:justify-between">
          <div className="flex gap-2 overflow-x-auto -mx-6 px-6 lg:mx-0 lg:px-0 [scrollbar-width:none]">
            <CategoryChip label="Todas" active={category === null} onClick={() => setCategory(null)} />
            {FRANCHISE_CATEGORIES.map((c) => (
              <CategoryChip key={c.value} label={c.label} active={category === c.value} onClick={() => setCategory(c.value)} />
            ))}
          </div>
          <SearchInput
            value={query}
            onChange={setQuery}
            pending={searchPending}
            label="Buscar franquia"
            className="w-full lg:w-72 shrink-0"
          />
        </div>

        {searching ? (
          searchResults.error && !searchResults.data ? (
            <p className="text-red-500">Não foi possível buscar franquias agora.</p>
          ) : searchPending && !searchResults.data ? (
            <p className="text-brand-slate/50">Buscando franquias…</p>
          ) : (searchResults.data ?? []).length === 0 ? (
            <p className="py-12 text-center text-brand-slate">Nenhuma franquia com “{debounced}”.</p>
          ) : (
            <section>
              <SectionHeading title="Resultados" count={searchResults.data!.length} />
              <MovieGrid showTitles items={searchResults.data!.map(franchiseItem)} />
            </section>
          )
        ) : catalog.error && !catalog.data ? (
          <p className="text-red-500">Não foi possível carregar as franquias.</p>
        ) : !catalog.data ? (
          <p className="text-brand-slate/50">Carregando franquias…</p>
        ) : (
          <div className="flex flex-col gap-14">
            {sections.map((s) => (
              <section key={s.value}>
                <SectionHeading title={s.label} count={s.items.length} />
                <MovieGrid showTitles items={s.items.map(franchiseItem)} />
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function franchiseItem(franchise: FranchiseSummary): MovieGridItem {
  const films = franchise.films === null ? null : `${franchise.films} ${franchise.films === 1 ? "filme" : "filmes"}`;
  const badge =
    franchise.type === "UNIVERSO" ? (
      <span className="text-brand-orange">Universo</span>
    ) : franchise.type === "SAGA" ? (
      <span className="text-brand-slate">Saga</span>
    ) : undefined;
  return {
    movie: { id: franchise.slug, title: franchise.name, posterPath: franchise.posterPath },
    href: franchiseHref(franchise),
    badge,
    subtitle: <span>{[films, franchiseYears(franchise.firstYear, franchise.lastYear)].filter(Boolean).join(" · ")}</span>,
  };
}

function CategoryChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 h-9 px-3.5 rounded-full border text-[13px] transition-colors ${active ? "border-brand-orange/60 bg-brand-orange/10 text-foreground" : "border-foreground/15 text-brand-slate hover:text-foreground hover:border-foreground/30"}`}
    >
      {label}
    </button>
  );
}
