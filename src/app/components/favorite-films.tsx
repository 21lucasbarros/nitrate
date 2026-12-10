"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircleIcon,
  CircleNotchIcon,
  DotsSixVerticalIcon,
  ImageIcon,
  PencilSimpleIcon,
  PlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useFetch } from "@/lib/hooks/use-fetch";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { getMovieByTmdbId, getMoviePosters, searchMovies } from "@/lib/services/movie-service";
import { MAX_FAVORITES, setMyFavorites, setMyMoviePoster } from "@/lib/services/user-service";
import type { Movie, MovieSearchResult } from "@/types/movie";
import { resultDetails } from "@/types/search";
import { filmHref } from "@/utils/movie-link";
import { posterUrl } from "@/utils/poster";
import { DraggableSlot, useFavoriteSlots } from "./favorite-slots";
import { PosterPicker } from "./poster-picker";
import { Modal } from "./ui/modal";
import { SearchInput } from "./ui/search-input";
import { MovieThumb } from "./ui/movie-thumb";
import { FilmPoster, POSTER_LINK } from "./movie-grid";

/** Os filmes favoritos no topo do perfil, na ordem escolhida. */
export function FavoriteFilms({ films, isMe, onEdit }: { films: Movie[]; isMe: boolean; onEdit: () => void }) {
  if (films.length === 0) {
    return isMe ? (
      <button
        onClick={onEdit}
        className="w-full flex items-center justify-center gap-2 py-8 rounded-md border border-dashed border-foreground/15 text-sm text-brand-slate hover:border-foreground/30 hover:text-foreground transition-colors"
      >
        <PlusIcon size={16} weight="bold" />
        Escolha seus {MAX_FAVORITES} filmes favoritos
      </button>
    ) : null;
  }

  // flex em vez de grid: no celular (3 por linha) a segunda linha, com o 4º e o 5º, fica centralizada
  const item = "w-[calc((100%-1.5rem)/3)] sm:w-[calc((100%-4rem)/5)]";

  return (
    <ol className="flex flex-wrap justify-center gap-3 sm:gap-4">
      {films.map((film) => (
        <li key={film.id} className={item}>
          {/* o mesmo hover dos outros pôsteres; o título aparece no painel, sem o title do link */}
          <Link href={filmHref(film)} className={POSTER_LINK}>
            <FilmPoster movie={film} size="w342" sizes="(min-width: 640px) 210px, 30vw" />
          </Link>
        </li>
      ))}
      {isMe && films.length < MAX_FAVORITES && (
        <li className={item}>
          <button
            onClick={onEdit}
            aria-label="Adicionar favorito"
            className="w-full aspect-2/3 flex items-center justify-center rounded-md border border-dashed border-foreground/15 text-brand-slate hover:border-foreground/30 hover:text-foreground transition-colors"
          >
            <PlusIcon size={20} />
          </button>
        </li>
      )}
    </ol>
  );
}

export function EditFavoritesButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 text-sm text-brand-slate hover:text-foreground transition-colors">
      <PencilSimpleIcon size={14} />
      Editar
    </button>
  );
}

const MIN_QUERY = 2;
const SEARCH_ID = "favorite-films-search";

/**
 * Modal para escolher e ordenar os favoritos: a busca à esquerda e as vagas à direita, e o pôster de
 * cada um dá para trocar ali mesmo. Salva tudo de uma vez (os pôsteres trocados e a lista).
 */
export function FavoritesEditor({ open, initial, onClose, onSaved }: {
  open: boolean;
  initial: Movie[];
  onClose: () => void;
  onSaved: (films: Movie[]) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label="Editar filmes favoritos" size="wide">
      {/* key: reabrir o modal recomeça da lista salva */}
      {open && <Editor key={initial.map((m) => `${m.id}:${m.posterPath}`).join(",")} initial={initial} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function Editor({ initial, onClose, onSaved }: { initial: Movie[]; onClose: () => void; onSaved: (films: Movie[]) => void }) {
  const slots = useFavoriteSlots(initial, MAX_FAVORITES);
  const [hover, setHover] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<number | null>(null); // tmdbId sendo importado
  // pôsteres trocados aqui e ainda não salvos, por id do filme: o que aparece na vaga e o que vai
  // para a API ("" = volta ao pôster do filme)
  const [posters, setPosters] = useState<Record<number, { shown: string; send: string }>>({});
  // o filme cujo seletor de pôster está aberto (ocupa o modal no lugar das vagas)
  const [pickingPoster, setPickingPoster] = useState<Movie | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debounced = useDebouncedValue(query.trim(), 350);
  const results = useFetch(debounced.length >= MIN_QUERY ? debounced : null, searchMovies);

  const isPicked = (id: number | null) => id !== null && slots.picks.some((m) => m.id === id);

  const add = async (result: MovieSearchResult) => {
    if (slots.full) return;
    setError(null);
    setAdding(result.tmdbId);
    try {
      // filme ainda não importado: o backend importa do TMDB na primeira vez
      const movie = await getMovieByTmdbId(result.tmdbId);
      if (!isPicked(movie.id)) slots.place(movie);
      setQuery("");
    } catch {
      setError("Não foi possível adicionar esse filme agora.");
    } finally {
      setAdding(null);
    }
  };

  /** clicar numa vaga vazia: ela recebe o próximo escolhido, e o foco vai para a busca */
  const choose = (index: number) => {
    slots.setTarget(index);
    requestAnimationFrame(() => document.getElementById(SEARCH_ID)?.focus());
  };

  /** o pôster que aparece na vaga: o trocado agora, ou o que já vinha (o escolhido antes ou o do filme) */
  const shownPoster = (movie: Movie) => posters[movie.id]?.shown ?? movie.posterPath;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      // os pôsteres antes: a lista que volta do salvar já vem com eles
      await Promise.all(Object.entries(posters).map(([id, { send }]) => setMyMoviePoster(Number(id), send)));
      onSaved(await setMyFavorites(slots.picks.map((m) => m.id)));
    } catch {
      setError("Não foi possível salvar. Tente novamente.");
      setSaving(false);
    }
  };

  if (pickingPoster) {
    return (
      <PosterPicker
        id={pickingPoster.id}
        load={getMoviePosters}
        kind="movie"
        title={pickingPoster.title}
        selected={shownPoster(pickingPoster)}
        backLabel="Voltar aos favoritos"
        onPick={(path, isDefault) => {
          setPosters((current) => ({ ...current, [pickingPoster.id]: { shown: path, send: isDefault ? "" : path } }));
          setPickingPoster(null);
        }}
        onBack={() => setPickingPoster(null)}
      />
    );
  }

  const searching = !slots.full && debounced.length >= MIN_QUERY;

  return (
    <div>
      <header className="pr-10">
        <h2 className="text-xl font-semibold">Filmes favoritos</h2>
        <p className="mt-0.5 text-sm text-brand-slate">
          Até {MAX_FAVORITES}, na ordem do perfil. Arraste para trocar de lugar e clique no pôster para escolher outro.
        </p>
      </header>

      {/* os resultados abrem por cima dos pôsteres: o modal não muda de tamanho enquanto busca */}
      <div className="relative mt-6">
        <SearchInput
          autoFocus={!slots.full}
          tone="panel"
          value={slots.full ? "" : query}
          onChange={setQuery}
          pending={results.loading}
          label={
            slots.full
              ? `As ${MAX_FAVORITES} vagas estão ocupadas. Tire um filme para escolher outro.`
              : slots.target !== null ? `Buscar um filme para a vaga ${slots.target + 1}` : "Buscar um filme"
          }
          className={slots.full ? "opacity-60" : ""}
          inputProps={{ id: SEARCH_ID, disabled: slots.full }}
        />
        {searching && (
          <ul className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto flex flex-col p-1.5 rounded-lg bg-surface ring-1 ring-foreground/10 shadow-2xl shadow-black/60">
            {results.loading && !results.data && (
              <li className="flex items-center gap-2 px-3 py-3 text-sm text-brand-slate">
                <CircleNotchIcon size={16} className="animate-spin" /> Buscando…
              </li>
            )}
            {results.data?.slice(0, 8).map((result) => {
              const already = isPicked(result.id);
              return (
                <li key={result.tmdbId}>
                  <button
                    onClick={() => add(result)}
                    disabled={already || adding !== null}
                    className="group w-full flex items-center gap-3 px-3 py-2 rounded-md text-left hover:bg-background/60 disabled:opacity-50 transition-colors"
                  >
                    <MovieThumb title={result.title} posterPath={result.posterPath} />
                    <span className="flex-1 min-w-0 truncate">
                      {result.title} <span className="text-brand-slate text-sm">{resultDetails(result.releaseYear, result.alsoKnownAs)}</span>
                    </span>
                    {adding === result.tmdbId ? (
                      <CircleNotchIcon size={16} className="animate-spin text-brand-slate" />
                    ) : already ? (
                      <span className="text-xs text-brand-slate">já está</span>
                    ) : (
                      <PlusIcon size={16} className="text-brand-slate group-hover:text-brand-orange transition-colors" />
                    )}
                  </button>
                </li>
              );
            })}
            {results.data?.length === 0 && <li className="px-3 py-3 text-sm text-brand-slate">Nenhum filme encontrado.</li>}
          </ul>
        )}
      </div>

      <ol className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3">
        {slots.slots.map((movie, i) => {
          const src = movie && posterUrl(shownPoster(movie), "w342");
          return (
            <li key={i} data-slot={i} className={`min-w-0 rounded-xl ${hover === i ? "ring-2 ring-brand-orange ring-offset-2 ring-offset-surface" : ""}`}>
              {movie ? (
                <DraggableSlot
                  index={i}
                  id={movie.id}
                  axis="x"
                  onSwap={slots.swap}
                  onRemove={slots.remove}
                  onHover={setHover}
                  className="group h-full flex flex-col gap-3 p-3 rounded-xl bg-background/50 ring-1 ring-foreground/10 hover:ring-foreground/20 transition-shadow"
                >
                  <div className="flex items-center justify-between">
                    <DotsSixVerticalIcon size={16} weight="bold" className="shrink-0 text-brand-slate/50 group-hover:text-foreground transition-colors" aria-hidden />
                    <button
                      type="button"
                      onClick={() => slots.remove(i)}
                      // não começa um arrastar ao clicar no X
                      onPointerDown={(e) => e.stopPropagation()}
                      aria-label={`Tirar ${movie.title}`}
                      title="Tirar"
                      className="p-0.5 rounded-full text-brand-slate hover:text-foreground hover:bg-surface-strong transition-colors"
                    >
                      <XIcon size={14} />
                    </button>
                  </div>
                  {/* o pôster abre o seletor; arrastar não conta como clique (DraggableSlot) */}
                  <button
                    type="button"
                    onClick={() => setPickingPoster(movie)}
                    aria-label={`Trocar o pôster de ${movie.title}`}
                    className="group/poster relative block w-full aspect-2/3 overflow-hidden rounded-md bg-surface ring-1 ring-foreground/10 shadow-lg shadow-black/40"
                  >
                    {src ? (
                      <Image src={src} alt="" fill sizes="(min-width: 640px) 170px, 45vw" draggable={false} className="object-cover pointer-events-none" />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center p-2 text-center text-xs text-brand-slate">{movie.title}</span>
                    )}
                    {/* sempre à vista: dá para trocar o pôster */}
                    <span className="absolute inset-x-0 bottom-0 pt-8 pb-2 bg-linear-to-t from-black/85 to-transparent pointer-events-none flex justify-center">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${
                          movie.id in posters ? "text-brand-orange" : "text-white/80 group-hover/poster:text-white"
                        }`}
                      >
                        <ImageIcon size={12} weight="bold" /> {movie.id in posters ? "Pôster trocado" : "Trocar pôster"}
                      </span>
                    </span>
                  </button>
                  <div className="text-center min-w-0">
                    <p className="text-sm font-medium leading-snug line-clamp-2" title={movie.title}>{movie.title}</p>
                    <p className="mt-0.5 text-xs text-brand-slate truncate">
                      {[movie.releaseYear, movie.director].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </DraggableSlot>
              ) : (
                <button
                  type="button"
                  onClick={() => choose(i)}
                  className={`w-full h-full flex flex-col gap-3 p-3 rounded-xl border border-dashed transition-colors ${
                    slots.target === i
                      ? "border-brand-orange/60 bg-brand-orange/5"
                      : "border-foreground/15 hover:border-foreground/30"
                  }`}
                >
                  {/* a mesma altura da linha de cima dos cartões cheios */}
                  <span className="h-[18px]" />
                  <span
                    className={`w-full aspect-2/3 rounded-md flex flex-col items-center justify-center gap-1.5 px-2 bg-foreground/[0.03] text-center text-xs ${
                      slots.target === i ? "text-brand-orange" : "text-brand-slate/60"
                    }`}
                  >
                    <PlusIcon size={18} />
                    {slots.target === i ? "Escolha na busca" : "Vaga livre"}
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <footer className="mt-6 pt-5 border-t border-foreground/10 flex flex-wrap items-center justify-end gap-3">
        <p className="mr-auto flex items-center gap-1.5 text-sm text-brand-slate">
          {error ? (
            <span className="text-brand-crimson">{error}</span>
          ) : (
            <>
              <CheckCircleIcon size={16} weight="fill" className={slots.full ? "text-brand-orange" : "text-brand-slate/50"} />
              {slots.picks.length} de {MAX_FAVORITES} filmes
              <span className="hidden sm:inline"> · Arraste para reordenar</span>
            </>
          )}
        </p>
        <button onClick={onClose} className="px-4 py-2 rounded-md text-sm text-brand-slate hover:text-foreground">
          Cancelar
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="px-5 py-2 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:bg-brand-btn/90 disabled:opacity-60"
        >
          {saving ? "Salvando…" : "Salvar"}
        </button>
      </footer>
    </div>
  );
}
