"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircleIcon, CircleNotchIcon, DotsSixVerticalIcon, PlusIcon, UserIcon, XIcon } from "@phosphor-icons/react";
import { useFetch } from "@/lib/hooks/use-fetch";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { searchPeople } from "@/lib/services/person-service";
import { MAX_FAVORITE_PEOPLE, setMyFavoritePeople } from "@/lib/services/user-service";
import { departmentLabel, type FavoritePeopleKind, type FavoritePerson, type PersonSummary } from "@/types/person";
import { DraggableSlot, useFavoriteSlots } from "./favorite-slots";
import { Modal } from "./ui/modal";
import { SearchInput } from "./ui/search-input";
import { PersonPhoto } from "./ui/person-photo";
import { personHref } from "@/utils/person-link";
import { profileUrl } from "@/utils/poster";

const LABELS: Record<FavoritePeopleKind, { title: string; search: string; department: string }> = {
  actors: {
    title: "Atores e atrizes favoritos",
    search: "Buscar um ator ou atriz",
    department: "Acting",
  },
  directors: {
    title: "Diretores favoritos",
    search: "Buscar um diretor ou diretora",
    department: "Directing",
  },
};

/**
 * Versão pequena da fileira, para a coluna lateral da aba Perfil: 5 retratos em pé, como os cartazes
 * dos filmes favoritos, com o nome por cima da foto (no celular o primeiro nome pequeno e o resto em
 * negrito; na lateral do computador, só o sobrenome).
 */
export function FavoritePeopleCompact({ kind, people, isMe, onEdit }: {
  kind: FavoritePeopleKind;
  people: FavoritePerson[];
  isMe: boolean;
  onEdit: () => void;
}) {
  if (people.length === 0) {
    return isMe ? (
      <button
        onClick={onEdit}
        className="w-full flex items-center justify-center gap-2 py-5 rounded-md border border-dashed border-foreground/15 text-sm text-brand-slate hover:border-foreground/30 hover:text-foreground transition-colors"
      >
        <PlusIcon size={14} weight="bold" />
        {kind === "actors" ? "Escolher atores e atrizes" : "Escolher diretores"}
      </button>
    ) : null;
  }

  return (
    <ol className="grid grid-cols-5 gap-2 lg:gap-1.5">
      {people.map((person) => {
        const src = profileUrl(person.profilePath, "h632");
        const [first, rest] = splitName(person.name);
        return (
          <li key={person.tmdbId}>
            <Link
              href={personHref(person)}
              title={person.name}
              className="group relative block aspect-2/3 overflow-hidden rounded-md bg-surface ring-1 ring-foreground/10 hover:ring-brand-orange transition-shadow"
            >
              {src ? (
                <Image src={src} alt={`Foto de ${person.name}`} fill sizes="80px" className="object-cover transition-transform duration-300 group-hover:scale-105" />
              ) : (
                <UserIcon size={24} weight="light" className="absolute inset-0 m-auto text-foreground/25" />
              )}
              {/* escurece o pé da foto para o nome ler em cima de qualquer retrato */}
              <span className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-black/90 via-black/50 to-transparent" />
              {/* no celular o cartão é grande e cabe o nome inteiro; na lateral do computador, só o sobrenome (o title mostra o resto) */}
              <span className="absolute inset-x-1.5 lg:inset-x-1 bottom-1.5 leading-[1.1] lg:text-center">
                {rest && <span className="block lg:hidden text-[10px] text-white/70 truncate">{first}</span>}
                <span className="block text-[11px] font-semibold text-white truncate">{rest || first}</span>
              </span>
            </Link>
          </li>
        );
      })}
      {isMe && people.length < MAX_FAVORITE_PEOPLE && (
        <li>
          <button
            onClick={onEdit}
            aria-label="Adicionar favorito"
            className="w-full aspect-2/3 flex items-center justify-center rounded-md border border-dashed border-foreground/15 text-brand-slate hover:border-foreground/30 hover:text-foreground transition-colors"
          >
            <PlusIcon size={16} />
          </button>
        </li>
      )}
    </ol>
  );
}

/** "Christopher Nolan" -> ["Christopher", "Nolan"]; nome de uma palavra só fica sem o resto */
function splitName(name: string): [string, string] {
  const i = name.indexOf(" ");
  return i < 0 ? [name, ""] : [name.slice(0, i), name.slice(i + 1)];
}

const MIN_QUERY = 2;
const SEARCH_ID = "favorite-people-search";

/**
 * Modal para escolher e ordenar atores ou diretores favoritos: a busca em cima e os 5 retratos embaixo.
 * Salva a lista inteira de uma vez.
 */
export function FavoritePeopleEditor({ kind, initial, onClose, onSaved }: {
  /** null = fechado */
  kind: FavoritePeopleKind | null;
  initial: FavoritePerson[];
  onClose: () => void;
  onSaved: (kind: FavoritePeopleKind, people: FavoritePerson[]) => void;
}) {
  return (
    <Modal open={kind !== null} onClose={onClose} label={kind ? `Editar ${LABELS[kind].title.toLowerCase()}` : ""} size="wide">
      {/* key: reabrir o modal recomeça da lista salva */}
      {kind && (
        <Editor
          key={`${kind}:${initial.map((p) => p.tmdbId).join(",")}`}
          kind={kind}
          initial={initial}
          onClose={onClose}
          onSaved={(people) => onSaved(kind, people)}
        />
      )}
    </Modal>
  );
}

function Editor({ kind, initial, onClose, onSaved }: {
  kind: FavoritePeopleKind;
  initial: FavoritePerson[];
  onClose: () => void;
  onSaved: (people: FavoritePerson[]) => void;
}) {
  const slots = useFavoriteSlots(initial, MAX_FAVORITE_PEOPLE);
  const [hover, setHover] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const labels = LABELS[kind];
  const debounced = useDebouncedValue(query.trim(), 350);
  const results = useFetch(debounced.length >= MIN_QUERY ? debounced : null, searchPeople);

  // quem é do departamento da lista aparece primeiro (a busca do TMDB mistura atores e equipe)
  const sorted = results.data
    ? [...results.data].sort((a, b) => Number(b.department === labels.department) - Number(a.department === labels.department))
    : undefined;

  const isPicked = (tmdbId: number) => slots.picks.some((p) => p.tmdbId === tmdbId);

  const add = (person: PersonSummary) => {
    if (slots.full || isPicked(person.tmdbId)) return;
    slots.place({ tmdbId: person.tmdbId, name: person.name, profilePath: person.profilePath, slug: person.slug });
    setQuery("");
  };

  /** clicar numa vaga vazia: ela recebe o próximo escolhido, e o foco vai para a busca */
  const choose = (index: number) => {
    slots.setTarget(index);
    requestAnimationFrame(() => document.getElementById(SEARCH_ID)?.focus());
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      onSaved(await setMyFavoritePeople(kind, slots.picks.map((p) => p.tmdbId)));
    } catch {
      setError("Não foi possível salvar. Tente novamente.");
      setSaving(false);
    }
  };

  const searching = !slots.full && debounced.length >= MIN_QUERY;
  const noun = kind === "actors" ? "pessoas" : "diretores";

  return (
    <div>
      <header className="pr-10">
        <h2 className="text-xl font-semibold">{labels.title}</h2>
        <p className="mt-0.5 text-sm text-brand-slate">Até {MAX_FAVORITE_PEOPLE}, na ordem do perfil. Arraste para trocar de lugar.</p>
      </header>

      {/* os resultados abrem por cima dos retratos: o modal não muda de tamanho enquanto busca */}
      <div className="relative mt-6">
        <SearchInput
          autoFocus={!slots.full}
          tone="panel"
          value={slots.full ? "" : query}
          onChange={setQuery}
          pending={results.loading}
          label={
            slots.full
              ? `As ${MAX_FAVORITE_PEOPLE} vagas estão ocupadas. Tire alguém para escolher outra pessoa.`
              : slots.target !== null ? `${labels.search} para a vaga ${slots.target + 1}` : labels.search
          }
          className={slots.full ? "opacity-60" : ""}
          inputProps={{ id: SEARCH_ID, disabled: slots.full }}
        />
        {searching && (
          <ul className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto flex flex-col p-1.5 rounded-lg bg-surface ring-1 ring-foreground/10 shadow-2xl shadow-black/60">
            {results.loading && !sorted && (
              <li className="flex items-center gap-2 px-3 py-3 text-sm text-brand-slate">
                <CircleNotchIcon size={16} className="animate-spin" /> Buscando…
              </li>
            )}
            {sorted?.slice(0, 8).map((person) => {
              const already = isPicked(person.tmdbId);
              const detail = [departmentLabel(person.department), ...person.knownFor.slice(0, 2)].filter(Boolean).join(" · ");
              return (
                <li key={person.tmdbId}>
                  <button
                    onClick={() => add(person)}
                    disabled={already}
                    className="group w-full flex items-center gap-3 px-3 py-2 rounded-md text-left hover:bg-background/60 disabled:opacity-50 transition-colors"
                  >
                    <PersonPhoto name={person.name} profilePath={person.profilePath} sizes="40px" className="w-10 shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block truncate">{person.name}</span>
                      {detail && <span className="block text-xs text-brand-slate truncate">{detail}</span>}
                    </span>
                    {already ? (
                      <span className="text-xs text-brand-slate">já está</span>
                    ) : (
                      <PlusIcon size={16} className="text-brand-slate group-hover:text-brand-orange transition-colors" />
                    )}
                  </button>
                </li>
              );
            })}
            {sorted?.length === 0 && <li className="px-3 py-3 text-sm text-brand-slate">Ninguém encontrado.</li>}
          </ul>
        )}
      </div>

      <ol className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3">
        {slots.slots.map((person, i) => {
          const src = person && profileUrl(person.profilePath, "h632");
          return (
            <li key={i} data-slot={i} className={`min-w-0 rounded-xl ${hover === i ? "ring-2 ring-brand-orange ring-offset-2 ring-offset-surface" : ""}`}>
              {person ? (
                <DraggableSlot
                  index={i}
                  id={person.tmdbId}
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
                      aria-label={`Tirar ${person.name}`}
                      title="Tirar"
                      className="p-0.5 rounded-full text-brand-slate hover:text-foreground hover:bg-surface-strong transition-colors"
                    >
                      <XIcon size={14} />
                    </button>
                  </div>
                  <span className="relative block w-full aspect-2/3 overflow-hidden rounded-md bg-surface ring-1 ring-foreground/10 shadow-lg shadow-black/40">
                    {src ? (
                      <Image src={src} alt="" fill sizes="(min-width: 640px) 170px, 45vw" draggable={false} className="object-cover pointer-events-none" />
                    ) : (
                      <UserIcon size={28} weight="light" className="absolute inset-0 m-auto text-foreground/25" />
                    )}
                  </span>
                  <p className="text-center text-sm font-medium leading-snug line-clamp-2" title={person.name}>{person.name}</p>
                </DraggableSlot>
              ) : (
                <button
                  type="button"
                  onClick={() => choose(i)}
                  className={`w-full h-full flex flex-col gap-3 p-3 rounded-xl border border-dashed transition-colors ${
                    slots.target === i ? "border-brand-orange/60 bg-brand-orange/5" : "border-foreground/15 hover:border-foreground/30"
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
              {slots.picks.length} de {MAX_FAVORITE_PEOPLE} {noun}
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
