"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowCounterClockwiseIcon,
  BellIcon,
  FilmReelIcon,
  TelevisionIcon,
  TrashIcon,
  TrophyIcon,
  UsersIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { useFetch } from "@/lib/hooks/use-fetch";
import {
  getMyNotifications,
  getUnreadNotificationsCount,
  markNotificationsRead,
  dismissNotifications,
  dismissAllNotifications,
  restoreNotifications,
} from "@/lib/services/user-service";
import type { AppNotification } from "@/lib/types/user";
import { filmHref } from "@/utils/movie-link";
import { seriesHref } from "@/utils/series-link";
import { seasonLabel } from "@/types/series";
import { achievementLabel, achievementLevelLabel, isRelic, isSuperfan } from "@/types/person";
import { timeAgo } from "@/utils/format";
import { achievementRelic } from "@/utils/relics";
import { Avatar } from "./ui/avatar";
import { PersonPhoto } from "./ui/person-photo";
import { Poster } from "./ui/poster";
import { RelicEmblem } from "./ui/relic-emblem";
import { SideDrawer } from "./ui/side-drawer";

// o radar roda uma vez por dia e seguidores novos não são urgentes: a cada poucos minutos basta
const POLL_MS = 5 * 60 * 1000;

const fetchNotifications = () => getMyNotifications();

type Category = "all" | "releases" | "social" | "achievements";
const CATEGORIES: { id: Category; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "releases", label: "Estreias" },
  { id: "social", label: "Social" },
  { id: "achievements", label: "Conquistas" },
];

function categoryOf(n: AppNotification): Exclude<Category, "all"> {
  if (n.type === "ACHIEVEMENT") return "achievements";
  if (n.type === "FOLLOW" || n.type === "COLLAB_INVITE" || n.type === "COLLAB_ACCEPTED") return "social";
  return "releases";
}

/** agrupa por Hoje, Esta semana e Anteriores, mantendo a ordem da lista */
function groupByDate(list: AppNotification[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = today.getTime() - 6 * 24 * 60 * 60 * 1000;
  const groups = [
    { label: "Hoje", items: [] as AppNotification[] },
    { label: "Esta semana", items: [] as AppNotification[] },
    { label: "Anteriores", items: [] as AppNotification[] },
  ];
  for (const n of list) {
    const t = new Date(n.createdAt).getTime();
    groups[t >= today.getTime() ? 0 : t >= weekAgo ? 1 : 2].items.push(n);
  }
  return groups.filter((g) => g.items.length > 0);
}

const byNewest = (a: AppNotification, b: AppNotification) => b.createdAt.localeCompare(a.createdAt);

/** Sino do header: estreias da watchlist e episódios novos (Radar de Estreias), seguidores novos, convites de review em conjunto e conquistas ganhas, numa gaveta à direita. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const list = useFetch(open ? "me" : null, fetchNotifications);

  const [category, setCategory] = useState<Category>("all");
  const [confirmClear, setConfirmClear] = useState(false);
  // o que acabou de sair da lista, para o Desfazer
  const [removed, setRemoved] = useState<AppNotification[] | null>(null);

  // contador de não lidas: na montagem e de tempos em tempos
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      getUnreadNotificationsCount()
        .then(({ count }) => !cancelled && setUnread(count))
        .catch(() => {});
    load();
    const interval = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // abrir conta como ler, mas só depois de a lista chegar: assim ela ainda mostra quais eram novas
  const hasUnreadInList = list.data?.some((n) => !n.read) ?? false;
  useEffect(() => {
    if (hasUnreadInList) markNotificationsRead().catch(() => {});
  }, [hasUnreadInList]);

  // o aviso de Desfazer some sozinho
  useEffect(() => {
    if (!removed) return;
    const timeout = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(timeout);
  }, [removed]);

  const openDrawer = () => {
    setUnread(0);
    setOpen(true);
  };

  const closeDrawer = () => {
    setOpen(false);
    setCategory("all");
    setConfirmClear(false);
    setRemoved(null);
  };

  const putBack = (items: AppNotification[]) =>
    list.setData((prev) => [...(prev ?? []), ...items].sort(byNewest));

  // some da lista na hora; se o servidor falhar, volta. `everything`: o Limpar tudo, que leva também as antigas fora da lista
  const remove = (ids: number[], everything = false) => {
    if (!list.data || ids.length === 0) return;
    const idSet = new Set(ids);
    const gone = list.data.filter((n) => idSet.has(n.id));
    setRemoved(gone);
    list.setData((prev) => (prev ?? []).filter((n) => !idSet.has(n.id)));
    setConfirmClear(false);
    (everything ? dismissAllNotifications() : dismissNotifications(ids)).catch(() => {
      putBack(gone);
      setRemoved(null);
    });
  };

  // no Desfazer do Limpar tudo, voltam as que estavam na lista; as antigas fora dela continuam dispensadas
  const undo = () => {
    if (!removed) return;
    const back = removed;
    putBack(back);
    setRemoved(null);
    restoreNotifications(back.map((n) => n.id)).catch(() => {
      const idSet = new Set(back.map((n) => n.id));
      list.setData((prev) => (prev ?? []).filter((n) => !idSet.has(n.id)));
    });
  };

  const all = list.data ?? [];
  // com um filtro ativo, limpar apaga só o que está na tela
  const visible = category === "all" ? all : all.filter((n) => categoryOf(n) === category);
  const clearLabel = category === "all" ? "Limpar tudo" : "Limpar estas";

  const header = (
    <>
      <div className="flex items-center gap-2 min-h-7">
        <p className="font-semibold">Notificações</p>
        {visible.length > 0 && (
          confirmClear ? (
            <span className="ml-auto flex items-center gap-1 text-xs">
              <span className="text-brand-slate">{clearLabel}?</span>
              <button
                type="button"
                onClick={() => remove(visible.map((n) => n.id), category === "all")}
                className="px-2 py-1 rounded-full font-medium text-brand-orange hover:bg-brand-orange/10 transition-colors"
              >
                Limpar
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2 py-1 rounded-full text-brand-slate hover:text-foreground hover:bg-foreground/5 transition-colors"
              >
                Cancelar
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs text-brand-slate hover:text-foreground hover:bg-foreground/5 transition-colors"
            >
              <TrashIcon size={14} />
              {clearLabel}
            </button>
          )
        )}
      </div>
      {all.length > 0 && (
        <div className="mt-3 -mx-1 flex gap-1.5 overflow-x-auto">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.id);
                setConfirmClear(false);
              }}
              aria-pressed={category === c.id}
              className={`shrink-0 px-3 py-1 rounded-full text-xs transition-colors ${
                category === c.id
                  ? "bg-foreground text-background font-medium"
                  : "bg-foreground/5 text-brand-slate hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </>
  );

  const undoBar = removed && (
    <div className="flex items-center gap-3 px-5 py-3 text-sm">
      <span className="flex-1 text-brand-slate">
        {removed.length === 1 ? "1 notificação removida" : `${removed.length} notificações removidas`}
      </span>
      <button
        type="button"
        onClick={undo}
        className="flex items-center gap-1.5 font-medium text-brand-orange hover:underline"
      >
        <ArrowCounterClockwiseIcon size={14} />
        Desfazer
      </button>
    </div>
  );

  return (
    <>
      <button
        onClick={openDrawer}
        aria-label={unread > 0 ? `Notificações (${unread} novas)` : "Notificações"}
        aria-expanded={open}
        className="relative p-2 text-brand-slate hover:text-foreground transition-colors"
      >
        <BellIcon size={18} weight={open ? "fill" : "regular"} />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-brand-orange text-[10px] font-bold leading-4 text-brand-btn-text text-center tabular-nums">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <SideDrawer
        open={open}
        onClose={closeDrawer}
        label="Notificações"
        title={header}
        footer={undoBar || undefined}
      >
        {!list.data ? (
          <p className="px-5 py-6 text-sm text-brand-slate/70">{list.error ? "Não foi possível carregar." : "Carregando…"}</p>
        ) : all.length === 0 ? (
          <div className="px-6 py-14 flex flex-col items-center text-center">
            <BellIcon size={36} weight="light" className="text-brand-slate/40" />
            <p className="mt-4 text-sm text-brand-slate leading-relaxed">
              Nenhum aviso ainda. Aqui aparecem os novos seguidores e, se você adicionar à watchlist filmes ou séries que
              ainda vão estrear, o Nitrate avisa quando chegarem aos cinemas, ao streaming ou forem ao ar, e também
              quando uma série que você acompanha ganhar temporada nova.
            </p>
          </div>
        ) : visible.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-brand-slate/70">Nada nesta categoria.</p>
        ) : (
          groupByDate(visible).map((g) => (
            <section key={g.label}>
              <h3 className="sticky top-0 z-10 px-5 pt-4 pb-1.5 bg-surface text-[11px] font-semibold uppercase tracking-wider text-brand-slate/70">
                {g.label}
              </h3>
              <ul>
                {g.items.map((n) => (
                  <NotificationItem key={n.id} notification={n} onSelect={closeDrawer} onDismiss={() => remove([n.id])} />
                ))}
              </ul>
            </section>
          ))
        )}
      </SideDrawer>
    </>
  );
}

/** o X que tira a notificação da lista */
interface RowExtras {
  onDismiss?: () => void;
}

function NotificationItem({ notification: n, onSelect, ...extras }: {
  notification: AppNotification;
  onSelect: () => void;
} & RowExtras) {
  if (n.type === "ACHIEVEMENT") return <AchievementItem notification={n} onSelect={onSelect} {...extras} />;

  if (n.type === "FOLLOW") {
    return (
      <NotificationRow href={`/u/${n.actor.username}`} read={n.read} onSelect={onSelect} {...extras}>
        <div className="w-10 shrink-0 flex justify-center">
          <Avatar name={n.actor.name} username={n.actor.username} avatar={n.actor.avatar} size="md" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug">
            <span className="font-medium">{n.actor.name}</span> começou a seguir você.
          </p>
          <p className="mt-0.5 text-xs text-brand-slate truncate">@{n.actor.username}</p>
          <p className="mt-1 text-[11px] text-brand-slate/60">{timeAgo(n.createdAt)}</p>
        </div>
      </NotificationRow>
    );
  }

  if (n.type === "COLLAB_INVITE" || n.type === "COLLAB_ACCEPTED") {
    const invite = n.type === "COLLAB_INVITE";
    const c = n.collaboration;
    // filme ou registro de série: o pôster, o título ("Ruptura, Temporada 2") e os endereços mudam
    const title = n.series
      ? `${n.series.name}${c.seasonNumber !== null ? `, ${seasonLabel(c.seasonNumber, c.episodeNumber)}` : ""}`
      : n.movie.title;
    const poster = n.series ? n.series.posterPath : n.movie.posterPath;
    const inviteHref = `/convite/${c.series ? "serie/" : ""}${c.id}`;
    // o aceite leva à review de quem aceitou; o convite, à página de responder
    const href = invite || !c.inviteeReviewId
      ? inviteHref
      : `/u/${n.actor.username}/${c.series ? "series" : "reviews"}/${c.inviteeReviewId}`;
    return (
      <NotificationRow href={href} read={n.read} onSelect={onSelect} {...extras}>
        <div className="relative w-10 shrink-0">
          <Poster title={title} posterPath={poster} size="w185" sizes="40px" />
          <span className="absolute -bottom-1.5 -right-1.5 rounded-full ring-2 ring-background">
            <Avatar name={n.actor.name} username={n.actor.username} avatar={n.actor.avatar} size="xs" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug">
            <span className="font-medium">{n.actor.name}</span>{" "}
            {invite ? "marcou que assistiu " : "aceitou a review em conjunto de "}
            <span className="font-medium">{title}</span>
            {invite ? " com você." : "."}
          </p>
          {invite && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-brand-slate">
              <UsersIcon size={12} />
              {c.status === "PENDING"
                ? "Responder ao convite de review em conjunto"
                : c.status === "ACCEPTED"
                  ? "Você aceitou"
                  : "Você recusou"}
            </p>
          )}
          <p className="mt-1 text-[11px] text-brand-slate/60">{timeAgo(n.createdAt)}</p>
        </div>
      </NotificationRow>
    );
  }

  if (n.type === "SERIES_PREMIERE" || n.type === "SERIES_SEASON" || n.type === "SERIES_EPISODE") {
    return (
      <NotificationRow href={seriesHref(n.series)} read={n.read} onSelect={onSelect} {...extras}>
        <div className="w-10 shrink-0">
          <Poster title={n.series.name} posterPath={n.series.posterPath} size="w185" sizes="40px" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug">
            <span className="font-medium">{n.series.name}</span>{" "}
            {n.type === "SERIES_SEASON"
              ? `ganhou a ${n.seasonNumber}ª temporada.`
              : n.type === "SERIES_EPISODE"
                ? "tem episódio novo."
                : "estreou."}
          </p>
          {n.detail && (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-slate">
              <TelevisionIcon size={12} />
              {n.detail}
            </p>
          )}
          <p className="mt-1 text-[11px] text-brand-slate/60">{timeAgo(n.createdAt)}</p>
        </div>
      </NotificationRow>
    );
  }

  const cinema = n.type === "CINEMA";
  return (
    <NotificationRow href={filmHref(n.movie)} read={n.read} onSelect={onSelect} {...extras}>
      <div className="w-10 shrink-0">
        <Poster title={n.movie.title} posterPath={n.movie.posterPath} size="w185" sizes="40px" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug">
          <span className="font-medium">{n.movie.title}</span>{" "}
          {cinema ? "chegou aos cinemas." : "chegou ao streaming."}
        </p>
        {n.detail && (
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-slate">
            {cinema ? <FilmReelIcon size={12} /> : <TelevisionIcon size={12} />}
            {n.detail}
          </p>
        )}
        <p className="mt-1 text-[11px] text-brand-slate/60">{timeAgo(n.createdAt)}</p>
      </div>
    </NotificationRow>
  );
}

/** conquista nova: o emblema da relíquia (ou a foto da pessoa) e o caminho até a aba Conquistas do perfil */
function AchievementItem({ notification: n, onSelect, ...extras }: {
  notification: Extract<AppNotification, { type: "ACHIEVEMENT" }>;
  onSelect: () => void;
} & RowExtras) {
  const { user } = useAuth();
  const a = n.achievement;
  const href = user ? `/u/${user.username}?tab=conquistas` : "/";
  const relic = isRelic(a.type) ? achievementRelic(a) : null;
  const subject = a.person;

  return (
    <NotificationRow href={href} read={n.read} onSelect={onSelect} {...extras}>
      <div className="w-10 shrink-0 flex justify-center">
        {relic ? (
          <RelicEmblem relic={relic} size="sm" secret={a.type === "RELIQUIA_SECRETA"} />
        ) : subject.username ? (
          <Avatar name={subject.name} username={subject.username} avatar={subject.avatar ?? null} size="md" />
        ) : (
          <PersonPhoto name={subject.name} profilePath={subject.profilePath} sizes="40px" className="w-10" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug">
          {/* os avisos antigos de uma relíquia que virou capítulo de um universo */}
          {relic && a.level === "CHAPTER" ? (
            <>Você completou o capítulo <span className="font-medium">{subject.name}</span>.</>
          ) : relic ? (
            <>Você ganhou a {a.type === "RELIQUIA_SECRETA" ? "relíquia secreta" : "relíquia"} <span className="font-medium">{relic.name}</span>.</>
          ) : isSuperfan(a.type) ? (
            <>Você agora é maior fã de <span className="font-medium">{subject.name}</span>.</>
          ) : (
            <>Você viu todos os filmes de <span className="font-medium">{subject.name}</span>.</>
          )}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-slate">
          <TrophyIcon size={12} />
          {/* nas relíquias, a franquia (na de era, o ator) */}
          {relic ? `${achievementLevelLabel(a)} · ${subject.name}` : achievementLabel(a.type)}
        </p>
        <p className="mt-1 text-[11px] text-brand-slate/60">{timeAgo(n.createdAt)}</p>
      </div>
    </NotificationRow>
  );
}

function NotificationRow({ href, read, onSelect, onDismiss, children }: {
  href: string;
  read: boolean;
  onSelect: () => void;
  children: React.ReactNode;
} & RowExtras) {
  return (
    <li className="group relative">
      <Link
        href={href}
        onClick={onSelect}
        className={`flex gap-3 px-5 py-3.5 hover:bg-surface-strong transition-colors ${onDismiss ? "pr-11" : ""} ${read ? "" : "bg-brand-orange/5"}`}
      >
        {children}
        {!read && <span className="mt-1.5 w-2 h-2 shrink-0 rounded-full bg-brand-orange" aria-label="Nova" />}
      </Link>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dispensar notificação"
          className="absolute top-2.5 right-2.5 p-1.5 rounded-full text-brand-slate hover:text-foreground hover:bg-foreground/10 transition-[opacity,color,background-color] pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 focus-visible:opacity-100"
        >
          <XIcon size={14} />
        </button>
      )}
    </li>
  );
}
