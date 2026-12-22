"use client";

import { useState } from "react";
import Link from "next/link";
import { UsersIcon } from "@phosphor-icons/react";
import type { UserSummary } from "@/lib/types/user";
import { Avatar } from "./ui/avatar";
import { Modal } from "./ui/modal";
import { SearchInput } from "./ui/search-input";

export type PeopleKind = "following" | "followers";

const TAB_LABELS: Record<PeopleKind, string> = { following: "seguindo", followers: "seguidores" };
const KINDS: PeopleKind[] = ["following", "followers"];

// a busca só aparece quando a lista já não cabe de uma olhada
const SEARCH_FROM = 7;

interface PeopleModalProps {
  kind: PeopleKind | null;
  onKindChange: (kind: PeopleKind) => void;
  onClose: () => void;
  /** nome de quem é o perfil */
  ownerName: string;
  counts: Record<PeopleKind, number>;
  /** null enquanto carrega */
  users: UserSummary[] | null;
  empty: string;
  /** as abas mostradas; com uma só, no lugar das abas fica o total */
  kinds?: PeopleKind[];
}

/** Quem o perfil segue e quem segue o perfil: abas para trocar, busca pelo nome e só a lista rola. */
export function PeopleModal({ kind, onKindChange, onClose, ownerName, counts, users, empty, kinds = KINDS }: PeopleModalProps) {
  return (
    <Modal
      open={kind !== null}
      onClose={onClose}
      label={kind === "following" ? `Quem ${ownerName} segue` : `Quem segue ${ownerName}`}
      size="narrow"
      flush
    >
      {kind && (
        <div className="flex flex-col max-h-[min(680px,calc(100dvh-2rem))]">
          <div className="shrink-0">
            <h2 className="px-6 pt-6 pr-16 text-base font-semibold truncate">{ownerName}</h2>
            {kinds.length === 1 ? (
              <p className="px-6 pt-1 pb-4 text-sm text-brand-slate border-b border-foreground/10">
                <span className="font-semibold text-foreground tabular-nums">{counts[kinds[0]]}</span> {TAB_LABELS[kinds[0]]}
              </p>
            ) : (
              <div role="tablist" className="grid grid-cols-2 mt-3 border-b border-foreground/10">
                {kinds.map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={kind === k}
                    onClick={() => onKindChange(k)}
                    className={`relative py-3 text-sm transition-colors ${
                      kind === k ? "text-foreground" : "text-brand-slate hover:text-foreground"
                    }`}
                  >
                    <span className="font-semibold tabular-nums">{counts[k]}</span> {TAB_LABELS[k]}
                    {kind === k && <span className="absolute -bottom-px inset-x-8 h-0.5 rounded-full bg-brand-orange" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* a key zera a busca ao trocar de aba */}
          <PeopleList key={kind} users={users} empty={empty} onSelect={onClose} />
        </div>
      )}
    </Modal>
  );
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function PeopleList({ users, empty, onSelect }: { users: UserSummary[] | null; empty: string; onSelect: () => void }) {
  const [query, setQuery] = useState("");
  const q = normalize(query.trim());
  const filtered = users && q
    ? users.filter((u) => normalize(u.name).includes(q) || normalize(u.username).includes(q))
    : users;

  return (
    <>
      {users && users.length >= SEARCH_FROM && (
        <div className="shrink-0 px-6 py-3 border-b border-foreground/5">
          <SearchInput value={query} onChange={setQuery} label="Buscar pelo nome" size="sm" tone="panel" />
        </div>
      )}

      <div className="scroll-fade flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {!filtered ? (
          <ul className="divide-y divide-foreground/5">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="flex items-center gap-3.5 px-6 py-3">
                <span className="w-10 h-10 rounded-full bg-foreground/5 animate-pulse" />
                <span className="flex flex-col gap-1.5">
                  <span className="h-3 w-32 rounded bg-foreground/5 animate-pulse" />
                  <span className="h-2.5 w-20 rounded bg-foreground/5 animate-pulse" />
                </span>
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <UsersIcon size={32} className="text-brand-slate/30" />
            <p className="text-sm text-brand-slate">{query ? `Ninguém com “${query.trim()}” por aqui.` : empty}</p>
          </div>
        ) : (
          <ul className="divide-y divide-foreground/5">
            {filtered.map((user) => (
              <li key={user.username}>
                <Link
                  href={`/u/${user.username}`}
                  onClick={onSelect}
                  className="group flex items-center gap-3.5 px-6 py-3 hover:bg-foreground/[0.03] transition-colors"
                >
                  <Avatar name={user.name} username={user.username} avatar={user.avatar} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium leading-tight truncate">{user.name}</span>
                    <span className="block text-sm text-brand-slate truncate">@{user.username}</span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-brand-slate/0 group-hover:text-brand-slate transition-colors">
                    Ver perfil
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
