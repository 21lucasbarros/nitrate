"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowsClockwiseIcon,
  CheckIcon,
  CircleNotchIcon,
  CrownIcon,
  FilmSlateIcon,
  NotePencilIcon,
  PulseIcon,
  StarIcon,
  TelevisionSimpleIcon,
  TrashIcon,
  TrendDownIcon,
  TrendUpIcon,
  UsersIcon,
  WarningIcon,
  XIcon,
} from "@phosphor-icons/react";

import Header from "@/app/components/header";
import { BadgeChip, BadgeIcon } from "@/app/components/badges";
import { Avatar } from "@/app/components/ui/avatar";
import { PersonPhoto } from "@/app/components/ui/person-photo";
import { Poster } from "@/app/components/ui/poster";
import { ReviewText } from "@/app/components/ui/review-text";
import { SectionHeading } from "@/app/components/ui/section-heading";
import { SearchInput } from "@/app/components/ui/search-input";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useFetch } from "@/lib/hooks/use-fetch";
import {
  awardBadge,
  awardSuperfan,
  awardSuperfanUser,
  dismissReport,
  getAchievementAwards,
  getAdminStats,
  getBadgeAwards,
  getBadgeCatalog,
  getOpenReportsCount,
  getReports,
  getUserBadges,
  removeReportedContent,
  revokeAchievement,
  revokeBadge,
} from "@/lib/services/admin-service";
import { getUserAchievements, searchPeople } from "@/lib/services/person-service";
import { searchUsers } from "@/lib/services/user-service";
import type { AdminDay, AdminRecentReview, AdminStats, AdminTopTitle } from "@/lib/types/admin";
import { REPORT_REASONS, type AdminReport, type ReportTarget } from "@/lib/types/report";
import type { Badge, UserSummary } from "@/lib/types/user";
import { achievementLevelLabel, flattenAchievements, type PersonSummary } from "@/types/person";
import { timeAgo } from "@/utils/format";
import { filmHref } from "@/utils/movie-link";
import { seriesHref, seriesReviewHref } from "@/utils/series-link";

const TABS = [
  { id: "geral", label: "Visão geral" },
  { id: "selos", label: "Selos" },
  { id: "conquistas", label: "Conquistas" },
  { id: "denuncias", label: "Denúncias" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const NOTE_MAX = 140; // igual ao BadgeService

const input =
  "w-full px-3 py-2.5 bg-transparent border border-foreground/15 rounded-md text-sm text-foreground placeholder:text-brand-slate/50 focus:outline-none focus:border-brand-blue focus:ring-1 focus:ring-brand-blue";

// o useFetch precisa de um argumento: "1" busca, null não
const fetchStats = () => getAdminStats();
const fetchCatalog = () => getBadgeCatalog();
const fetchAwards = () => getBadgeAwards();
const fetchAchievementAwards = () => getAchievementAwards();
const fetchOpenReports = () => getOpenReportsCount();
const fetchReports = (all: boolean) => getReports(all);

export default function AdminPage() {
  const { status, user } = useAuth();
  const [tab, setTab] = useState<TabId>("geral");
  // o número de denúncias abertas na aba, para o admin ver de qualquer seção que há o que revisar
  const openReports = useFetch(user?.admin ? "1" : null, fetchOpenReports);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      <main className="pt-28 sm:pt-32 pb-24 px-6 max-w-[1100px] mx-auto">
        {status !== "authenticated" ? (
          <Loading />
        ) : !user.admin ? (
          // quem não é admin vê o mesmo que numa página que não existe
          <div className="py-32 text-center">
            <h1 className="text-2xl font-semibold">Página não encontrada.</h1>
            <Link href="/" className="mt-3 inline-block text-brand-slate hover:text-foreground">Voltar para o início</Link>
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Painel</h1>
            <div
              role="tablist"
              aria-label="Seções do painel"
              className="mt-6 flex gap-6 shadow-[inset_0_-1px_0_rgb(236_237_238/0.1)]"
            >
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`pb-3 text-sm border-b-2 transition-colors ${tab === t.id ? "border-brand-orange text-foreground" : "border-transparent text-brand-slate hover:text-foreground"}`}
                >
                  {t.label}
                  {t.id === "denuncias" && !!openReports.data?.count && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-brand-crimson/15 text-[11px] font-semibold tabular-nums text-brand-crimson">
                      {openReports.data.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <section role="tabpanel" className="pt-8">
              {tab === "geral" ? (
                <Overview />
              ) : tab === "selos" ? (
                <Badges />
              ) : tab === "conquistas" ? (
                <Achievements />
              ) : (
                <Reports onChange={openReports.reload} />
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ visão geral */

function Overview() {
  const stats = useFetch("1", fetchStats);

  if (!stats.data) {
    return stats.error ? <ErrorMessage error={stats.error} onRetry={stats.reload} /> : <Loading />;
  }

  const { users, content, days } = stats.data;
  const today = days[days.length - 1];
  const logs7d = content.reviews7d + content.seriesReviews7d;

  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brand-slate">
          <span className="inline-flex items-center gap-2 text-foreground font-medium">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-brand-emerald opacity-60 animate-ping" />
              <span className="relative inline-flex size-2 rounded-full bg-brand-emerald" />
            </span>
            Hoje
          </span>
          <span><Strong>{users.active1d}</Strong> ativas nas últimas 24 h</span>
          <span><Strong>{today.reviews + today.seriesReviews}</Strong> registros</span>
          <span><Strong>{today.signups}</Strong> {today.signups === 1 ? "cadastro" : "cadastros"}</span>
        </p>
        <button
          onClick={stats.reload}
          disabled={stats.loading}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-brand-slate ring-1 ring-foreground/10 hover:text-foreground hover:ring-foreground/20 disabled:opacity-50 transition-colors"
        >
          <ArrowsClockwiseIcon size={14} className={stats.loading ? "animate-spin" : ""} /> Atualizar
        </button>
      </div>

      <div className="-mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          icon={<UsersIcon size={14} />}
          label="Contas"
          value={users.total}
          trend={<Trend current={users.new7d} previous={users.newPrev7d} />}
          sub={<>+{fmt(users.new7d)} na semana · +{fmt(users.new30d)} no mês</>}
          spark={days.map((d) => d.signups)}
        />
        <KpiCard
          icon={<PulseIcon size={14} />}
          label="Ativas no mês"
          value={users.active30d}
          sub={<>{fmt(users.active7d)} na semana · {fmt(users.active1d)} hoje</>}
          progress={share(users.active30d, users.total)}
          progressLabel={`${share(users.active30d, users.total)}% das contas`}
        />
        <KpiCard
          icon={<NotePencilIcon size={14} />}
          label="Registros na semana"
          value={logs7d}
          trend={<Trend current={logs7d} previous={content.logsPrev7d} />}
          sub={<>{fmt(content.reviews7d)} filmes · {fmt(content.seriesReviews7d)} séries</>}
          spark={days.map((d) => d.reviews + d.seriesReviews)}
        />
        <KpiCard
          icon={<CheckIcon size={14} weight="bold" />}
          label="Já registraram algo"
          value={users.withLogs}
          sub={<>{fmt(users.verified)} com e-mail confirmado ({share(users.verified, users.total)}%)</>}
          progress={share(users.withLogs, users.total)}
          progressLabel={`${share(users.withLogs, users.total)}% das contas`}
        />
      </div>

      <ActivityChart days={days} />

      <div className="grid gap-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
        <ContentBreakdown content={content} />
        <Community users={users} content={content} />
      </div>

      <div className="grid gap-14 lg:grid-cols-2 lg:gap-10">
        <TopTitles title="Filmes em alta no mês" kind="movie" items={stats.data.topMovies} />
        <TopTitles title="Séries em alta no mês" kind="series" items={stats.data.topSeries} />
      </div>

      <div className="grid gap-14 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-10">
        <RecentReviews reviews={stats.data.recentReviews} />
        <Ratings ratings={stats.data.ratings} />
      </div>

      <div className="grid gap-14 lg:grid-cols-3 lg:gap-8">
        <RecentUsers users={stats.data.recentUsers} />
        <TopReviewers users={stats.data.topReviewers} />
        <TopFollowed users={stats.data.topFollowed} />
      </div>
    </div>
  );
}

function Strong({ children }: { children: number }) {
  return <span className="font-semibold text-foreground tabular-nums">{fmt(children)}</span>;
}

function KpiCard({
  icon,
  label,
  value,
  sub,
  trend,
  spark,
  progress,
  progressLabel,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: React.ReactNode;
  trend?: React.ReactNode;
  spark?: number[];
  progress?: number;
  progressLabel?: string;
}) {
  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-surface ring-1 ring-foreground/5 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs text-brand-slate">
          <span className="text-brand-orange">{icon}</span> {label}
        </span>
        {trend}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{fmt(value)}</p>
      <p className="mt-1 text-xs text-brand-slate/80 leading-snug">{sub}</p>
      {progress !== undefined && (
        <div className="mt-auto pt-4">
          <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
            <div className="h-full rounded-full bg-brand-orange" style={{ width: `${progress}%` }} />
          </div>
          {progressLabel && <p className="mt-1.5 text-[11px] text-brand-slate/70 tabular-nums">{progressLabel}</p>}
        </div>
      )}
      {spark && (
        <div className="mt-auto -mx-4 -mb-4 pt-3 text-brand-orange" aria-hidden="true">
          <Sparkline values={spark} />
        </div>
      )}
    </div>
  );
}

/** linha com área dos últimos 30 dias, sem eixos */
function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const points = values
    .map((v, i) => `${((i / Math.max(1, values.length - 1)) * 100).toFixed(2)},${(30 - (v / max) * 26).toFixed(2)}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="block h-10 w-full">
      <polygon points={`0,32 ${points} 100,32`} className="fill-current opacity-10" />
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** comparação com a semana anterior: "+25%", "−10%" ou "novo" quando antes era zero */
function Trend({ current, previous }: { current: number; previous: number }) {
  if (current === 0 && previous === 0) return null;
  const up = current >= previous;
  const diff = previous === 0 ? null : Math.round(((current - previous) / previous) * 100);
  return (
    <span
      title={`Semana anterior: ${fmt(previous)}`}
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${up ? "bg-brand-emerald/10 text-brand-emerald" : "bg-brand-crimson/10 text-brand-crimson"}`}
    >
      {up ? <TrendUpIcon size={12} weight="bold" /> : <TrendDownIcon size={12} weight="bold" />}
      {diff === null ? "novo" : `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${Math.abs(diff)}%`}
    </span>
  );
}

const METRICS = [
  { id: "logs", label: "Registros" },
  { id: "signups", label: "Cadastros" },
  { id: "reviewers", label: "Pessoas registrando" },
] as const;

type MetricId = (typeof METRICS)[number]["id"];

/** filmes embaixo e séries em cima, na métrica de registros; as outras são uma barra só */
function dayParts(d: AdminDay, metric: MetricId): [number, number] {
  if (metric === "logs") return [d.reviews, d.seriesReviews];
  return [d[metric], 0];
}

function ActivityChart({ days }: { days: AdminDay[] }) {
  const [metric, setMetric] = useState<MetricId>("logs");
  const totals = days.map((d) => dayParts(d, metric)[0] + dayParts(d, metric)[1]);
  const max = Math.max(1, ...totals);
  const total = totals.reduce((a, b) => a + b, 0);
  const label = METRICS.find((m) => m.id === metric)!.label;
  const movies = days.reduce((a, d) => a + d.reviews, 0);
  const series = days.reduce((a, d) => a + d.seriesReviews, 0);

  return (
    <div>
      <SectionHeading
        title="Últimos 30 dias"
        action={
          <div className="flex gap-0.5 rounded-md p-0.5 ring-1 ring-foreground/10">
            {METRICS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMetric(m.id)}
                aria-pressed={metric === m.id}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${metric === m.id ? "bg-surface-strong text-foreground" : "text-brand-slate hover:text-foreground"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        }
      />
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <p className="text-sm text-brand-slate">
          {metric === "reviewers" ? (
            <>pico de <span className="text-foreground font-semibold tabular-nums">{fmt(max)}</span> pessoas num dia · média de <span className="text-foreground font-semibold tabular-nums">{decimal(total / days.length)}</span></>
          ) : (
            <><span className="text-foreground text-lg font-semibold tabular-nums">{fmt(total)}</span> {label.toLowerCase()} no período · média de {decimal(total / days.length)} por dia</>
          )}
        </p>
        {metric === "logs" && (
          <p className="flex items-center gap-4 text-xs text-brand-slate">
            <Legend className="bg-brand-orange" label={`Filmes · ${fmt(movies)}`} />
            <Legend className="bg-brand-violet" label={`Séries · ${fmt(series)}`} />
          </p>
        )}
      </div>

      <div className="relative mt-5 h-48">
        {/* linhas de referência: o máximo e a metade */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
          {[max, max / 2, 0].map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-6 text-right text-[10px] tabular-nums text-brand-slate/50">{i === 2 ? "" : decimal(v)}</span>
              <span className={`h-px flex-1 ${i === 2 ? "bg-foreground/10" : "border-t border-dashed border-foreground/[0.07]"}`} />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 left-8 flex items-end gap-[3px]" role="img" aria-label={`${label} por dia nos últimos 30 dias`}>
          {days.map((d, i) => {
            const [bottom, top] = dayParts(d, metric);
            const value = bottom + top;
            const last = i === days.length - 1;
            return (
              <div key={d.date} className="group relative flex h-full flex-1 items-end">
                {value > 0 ? (
                  <div
                    className="flex w-full flex-col overflow-hidden rounded-t-sm opacity-80 group-hover:opacity-100 transition-opacity"
                    style={{ height: `${Math.max(3, (value / max) * 100)}%` }}
                  >
                    {top > 0 && <div className="w-full bg-brand-violet" style={{ flexGrow: top }} />}
                    <div className={`w-full ${last ? "bg-brand-orange" : "bg-brand-orange/85"}`} style={{ flexGrow: bottom }} />
                  </div>
                ) : (
                  <div className="h-0.5 w-full bg-foreground/10" />
                )}
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-surface-strong px-2.5 py-1.5 text-[11px] text-foreground opacity-0 shadow-lg ring-1 ring-foreground/10 transition-opacity group-hover:opacity-100">
                  <span className="block text-brand-slate">{dayLabel(d.date)}</span>
                  <span className="font-semibold tabular-nums">{fmt(value)}</span> {label.toLowerCase()}
                  {metric === "logs" && value > 0 && (
                    <span className="block text-brand-slate tabular-nums">{fmt(bottom)} filmes · {fmt(top)} séries</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 ml-8 flex justify-between text-[11px] text-brand-slate/60">
        <span>{dayLabel(days[0].date)}</span>
        <span>{dayLabel(days[Math.floor(days.length / 2)].date)}</span>
        <span>hoje</span>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <span className={`size-2 rounded-sm ${className}`} /> {label}
    </span>
  );
}

function ContentBreakdown({ content }: { content: AdminStats["content"] }) {
  const rows: { label: string; movies: number; series: number }[] = [
    { label: "Registros no diário", movies: content.reviews, series: content.seriesReviews },
    { label: "Nos últimos 30 dias", movies: content.reviews30d, series: content.seriesReviews30d },
    { label: "Com texto (reviews)", movies: content.writtenReviews, series: content.seriesWrittenReviews },
    { label: "Curtidas em reviews", movies: content.reviewLikes, series: content.seriesReviewLikes },
    { label: "Comentários em reviews", movies: content.reviewComments, series: content.seriesReviewComments },
    { label: "Na watchlist", movies: content.watchlist, series: content.seriesWatchlist },
    { label: "No acervo", movies: content.movies, series: content.series },
  ];
  const movieShare = share(content.reviews, content.reviews + content.seriesReviews);

  return (
    <div>
      <SectionHeading title="Filmes e séries" />
      <div className="flex items-center justify-between text-xs text-brand-slate">
        <span className="inline-flex items-center gap-1.5"><FilmSlateIcon size={14} className="text-brand-orange" /> Filmes · {movieShare}% dos registros</span>
        <span className="inline-flex items-center gap-1.5">{100 - movieShare}% · Séries <TelevisionSimpleIcon size={14} className="text-brand-violet" /></span>
      </div>
      <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-foreground/10">
        <div className="bg-brand-orange" style={{ width: `${movieShare}%` }} />
        <div className="flex-1 bg-brand-violet" />
      </div>
      <table className="mt-5 w-full text-sm">
        <thead>
          <tr className="text-xs text-brand-slate/70">
            <th className="pb-2 text-left font-normal" />
            <th className="pb-2 text-right font-normal">Filmes</th>
            <th className="pb-2 text-right font-normal">Séries</th>
            <th className="pb-2 text-right font-normal">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-foreground/5">
          {rows.map((row) => (
            <tr key={row.label}>
              <td className="py-2.5 text-brand-slate">{row.label}</td>
              <td className="py-2.5 text-right tabular-nums">{fmt(row.movies)}</td>
              <td className="py-2.5 text-right tabular-nums">{fmt(row.series)}</td>
              <td className="py-2.5 text-right font-semibold tabular-nums">{fmt(row.movies + row.series)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Community({ users, content }: { users: AdminStats["users"]; content: AdminStats["content"] }) {
  const logs = content.reviews + content.seriesReviews;
  const written = content.writtenReviews + content.seriesWrittenReviews;
  const items: { label: string; value: number | string; hint?: string }[] = [
    { label: "Reviews com texto", value: `${share(written, logs)}%`, hint: "dos registros" },
    { label: "Registros por conta ativa", value: decimal(logs / Math.max(1, users.withLogs)), hint: "entre quem já registrou" },
    { label: "Listas", value: content.lists, hint: `${fmt(content.listLikes)} curtidas · ${fmt(content.listComments)} comentários` },
    { label: "Seguidas", value: content.follows, hint: `${decimal(content.follows / Math.max(1, users.total))} por conta` },
    { label: "Selos concedidos", value: content.badges },
    { label: "Conquistas", value: content.achievements },
  ];

  return (
    <div>
      <SectionHeading title="Comunidade" />
      <dl className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg bg-surface ring-1 ring-foreground/5 p-3.5">
            <dt className="text-xs text-brand-slate">{item.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{typeof item.value === "number" ? fmt(item.value) : item.value}</dd>
            {item.hint && <dd className="mt-0.5 text-[11px] text-brand-slate/70 leading-snug">{item.hint}</dd>}
          </div>
        ))}
      </dl>
    </div>
  );
}

function TopTitles({ title, kind, items }: { title: string; kind: "movie" | "series"; items: AdminTopTitle[] }) {
  const max = Math.max(1, ...items.map((t) => t.logs));
  return (
    <div>
      <SectionHeading title={title} />
      {items.length === 0 ? (
        <p className="text-sm text-brand-slate">Nada registrado nos últimos 30 dias.</p>
      ) : (
        <ol className="flex flex-col gap-1">
          {items.map((t, i) => (
            <li key={t.tmdbId}>
              <Link
                href={kind === "movie" ? filmHref({ id: t.id!, slug: t.slug }) : seriesHref({ slug: t.slug, tmdbId: t.tmdbId })}
                className="group flex items-center gap-3 rounded-md px-2 py-1.5 -mx-2 hover:bg-surface transition-colors"
              >
                <span className="w-4 text-right text-xs tabular-nums text-brand-slate/60">{i + 1}</span>
                <Poster title={t.title} posterPath={t.posterPath} size="w185" sizes="36px" className="w-9 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium group-hover:text-brand-orange transition-colors">
                    {t.title}
                    {t.year && <span className="ml-1.5 font-normal text-brand-slate/70">{t.year}</span>}
                  </span>
                  <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-foreground/5">
                    <span
                      className={`block h-full rounded-full ${kind === "movie" ? "bg-brand-orange/70" : "bg-brand-violet/70"}`}
                      style={{ width: `${(t.logs / max) * 100}%` }}
                    />
                  </span>
                </span>
                <span className="w-16 text-right">
                  <span className="block text-sm font-semibold tabular-nums">{fmt(t.logs)}</span>
                  {t.avgRating !== null && (
                    <span className="inline-flex items-center gap-0.5 text-[11px] text-brand-slate tabular-nums">
                      <StarIcon size={10} weight="fill" className="text-brand-orange" /> {decimal(t.avgRating)}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function RecentReviews({ reviews }: { reviews: AdminRecentReview[] }) {
  return (
    <div>
      <SectionHeading title="Reviews recentes" />
      {reviews.length === 0 ? (
        <p className="text-sm text-brand-slate">Nenhuma review com texto ainda.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-foreground/5">
          {reviews.map((r) => (
            <li key={`${r.kind}-${r.id}`}>
              <Link
                href={r.kind === "movie" ? `/u/${r.user.username}/reviews/${r.id}` : seriesReviewHref(r)}
                className="group flex gap-3 py-3"
              >
                <Poster title={r.title} posterPath={r.posterPath} size="w185" sizes="44px" className="w-11 shrink-0 self-start" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-xs text-brand-slate">
                    <Avatar name={r.user.name} username={r.user.username} avatar={r.user.avatar} size="xs" />
                    <span className="truncate"><span className="text-foreground/90">{r.user.name}</span> · {timeAgo(r.createdAt)}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-medium">
                    {r.kind === "movie" ? (
                      <FilmSlateIcon size={13} className="shrink-0 text-brand-orange" />
                    ) : (
                      <TelevisionSimpleIcon size={13} className="shrink-0 text-brand-violet" />
                    )}
                    <span className="truncate group-hover:text-brand-orange transition-colors">{r.title}</span>
                    {r.rating !== null && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-normal text-brand-slate tabular-nums">
                        <StarIcon size={11} weight="fill" className="text-brand-orange" /> {decimal(r.rating)}
                      </span>
                    )}
                    {r.spoiler && (
                      <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-brand-crimson/10 text-brand-crimson">
                        Spoiler
                      </span>
                    )}
                  </p>
                  <ReviewText text={r.excerpt} inline className="mt-1 line-clamp-2 text-sm text-brand-slate leading-relaxed" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Ratings({ ratings }: { ratings: AdminStats["ratings"] }) {
  const count = ratings.reduce((a, r) => a + r.count, 0);
  const max = Math.max(1, ...ratings.map((r) => r.count));
  const average = count > 0 ? ratings.reduce((a, r) => a + r.rating * r.count, 0) / count : null;

  return (
    <div>
      <SectionHeading title="Notas" count={count} />
      {average === null ? (
        <p className="text-sm text-brand-slate">Ninguém deu nota ainda.</p>
      ) : (
        <>
          <p className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">{decimal(average)}</span>
            <span className="text-sm text-brand-slate">de média, filmes e séries</span>
          </p>
          <div className="mt-5 flex h-36 items-end gap-1.5" role="img" aria-label="Quantas notas em cada valor, de meia a cinco estrelas">
            {ratings.map((r) => (
              <div key={r.rating} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                <div
                  className={`w-full rounded-t-sm transition-colors ${r.count === max ? "bg-brand-orange" : "bg-brand-orange/40 group-hover:bg-brand-orange/70"}`}
                  style={{ height: r.count > 0 ? `${Math.max(3, (r.count / max) * 100)}%` : "2px" }}
                />
                <span className="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded bg-surface-strong px-2 py-1 text-[11px] opacity-0 ring-1 ring-foreground/10 transition-opacity group-hover:opacity-100">
                  <span className="font-semibold tabular-nums">{fmt(r.count)}</span> · {share(r.count, count)}%
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-1.5 text-[10px] text-brand-slate/60">
            {ratings.map((r) => (
              <span key={r.rating} className="flex-1 text-center tabular-nums">{r.rating % 1 === 0 ? r.rating : "½"}</span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function RecentUsers({ users }: { users: AdminStats["recentUsers"] }) {
  return (
    <div>
      <SectionHeading title="Cadastros recentes" />
      {users.length === 0 ? (
        <p className="text-sm text-brand-slate">Ninguém ainda.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-foreground/5">
          {users.map(({ user, createdAt, lastSeenAt, reviews }) => (
            <li key={user.username}>
              <UserRow user={user} hint={`entrou ${timeAgo(createdAt)}${lastSeenAt ? ` · visto ${timeAgo(lastSeenAt)}` : ""}`}>
                <span className={`text-sm tabular-nums ${reviews > 0 ? "font-semibold" : "text-brand-slate/50"}`} title="Registros de filmes">
                  {fmt(reviews)}
                </span>
              </UserRow>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TopReviewers({ users }: { users: AdminStats["topReviewers"] }) {
  return (
    <div>
      <SectionHeading title="Quem mais registrou no mês" />
      {users.length === 0 ? (
        <p className="text-sm text-brand-slate">Nenhum registro nos últimos 30 dias.</p>
      ) : (
        <RankedUsers items={users.map(({ user, reviews }) => ({ user, value: reviews }))} />
      )}
    </div>
  );
}

function TopFollowed({ users }: { users: AdminStats["topFollowed"] }) {
  return (
    <div>
      <SectionHeading title="Mais seguidos" />
      {users.length === 0 ? (
        <p className="text-sm text-brand-slate">Ninguém segue ninguém ainda.</p>
      ) : (
        <RankedUsers items={users.map(({ user, followers }) => ({ user, value: followers }))} />
      )}
    </div>
  );
}

function RankedUsers({ items }: { items: { user: UserSummary; value: number }[] }) {
  return (
    <ol className="flex flex-col divide-y divide-foreground/5">
      {items.map(({ user, value }, i) => (
        <li key={user.username} className="flex items-center gap-3">
          <span className={`w-4 text-right text-xs tabular-nums ${i < 3 ? "font-semibold text-brand-orange" : "text-brand-slate/60"}`}>{i + 1}</span>
          <div className="min-w-0 flex-1">
            <UserRow user={user}>
              <span className="text-sm font-semibold tabular-nums">{fmt(value)}</span>
            </UserRow>
          </div>
        </li>
      ))}
    </ol>
  );
}

function UserRow({ user, hint, children }: { user: UserSummary; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <Link href={`/u/${user.username}`} className="flex items-center gap-3 min-w-0 flex-1 group">
        <Avatar name={user.name} username={user.username} avatar={user.avatar} size="sm" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium group-hover:text-brand-orange transition-colors">{user.name}</span>
          <span className="block truncate text-xs text-brand-slate">{hint ?? `@${user.username}`}</span>
        </span>
      </Link>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ selos */

function Badges() {
  const catalog = useFetch("1", fetchCatalog);
  const awards = useFetch("1", fetchAwards);
  const [selected, setSelected] = useState<UserSummary | null>(null);

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
      <div className="min-w-0">
        <SectionHeading title="Dar um selo" />
        {selected ? (
          catalog.data ? (
            <UserBadgeEditor
              key={selected.username}
              user={selected}
              // o VERIFICADO não é mais um selo concedível: a verificação é só da conta oficial
              catalog={catalog.data.filter((badge) => badge.type !== "VERIFICADO")}
              onClose={() => setSelected(null)}
              onChange={awards.reload}
            />
          ) : catalog.error ? (
            <ErrorMessage error={catalog.error} onRetry={catalog.reload} />
          ) : (
            <Loading />
          )
        ) : (
          <UserPicker onPick={setSelected} />
        )}
      </div>

      <aside className="min-w-0">
        <SectionHeading title="Selos concedidos" count={awards.data?.length} />
        {!awards.data ? (
          awards.error ? <ErrorMessage error={awards.error} onRetry={awards.reload} /> : <Loading />
        ) : awards.data.length === 0 ? (
          <p className="text-sm text-brand-slate">Nenhum selo concedido ainda.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {awards.data.map(({ user, badge }) => (
              <li key={`${user.username}|${badge.type}`}>
                <button
                  onClick={() => setSelected(user)}
                  className="w-full flex items-center gap-3 rounded-md px-2 py-2 -mx-2 text-left hover:bg-surface transition-colors"
                >
                  <Avatar name={user.name} username={user.username} avatar={user.avatar} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{user.name}</span>
                    {badge.note && <span className="block truncate text-xs text-brand-slate">{badge.note}</span>}
                  </span>
                  <BadgeChip badge={badge} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}

function UserPicker({ onPick }: { onPick: (user: UserSummary) => void }) {
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query.trim(), 250);
  const results = useFetch(debounced.length >= 2 ? debounced : null, searchUsers);

  return (
    <div>
      <SearchInput
        autoFocus
        value={query}
        onChange={setQuery}
        pending={results.loading}
        label="Buscar perfil"
        placeholder="Buscar pelo nome ou @"
      />
      {debounced.length >= 2 && (
        <div className="mt-3">
          {!results.data ? (
            results.error ? <ErrorMessage error={results.error} onRetry={results.reload} /> : <Loading />
          ) : results.data.length === 0 ? (
            <p className="py-4 text-sm text-brand-slate">Ninguém encontrado com “{debounced}”.</p>
          ) : (
            <ul className="flex flex-col">
              {results.data.map((user) => (
                <li key={user.username}>
                  <button
                    onClick={() => onPick(user)}
                    className="w-full flex items-center gap-3 rounded-md px-2 py-2 -mx-2 text-left hover:bg-surface transition-colors"
                  >
                    <Avatar name={user.name} username={user.username} avatar={user.avatar} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{user.name}</span>
                      <span className="block truncate text-xs text-brand-slate">@{user.username}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {debounced.length < 2 && (
        <p className="mt-3 text-sm text-brand-slate/70">Encontre a pessoa e escolha o selo. Dá para escrever uma nota, como “Primeiro investidor do Nitrate”.</p>
      )}
    </div>
  );
}

function UserBadgeEditor({
  user,
  catalog,
  onClose,
  onChange,
}: {
  user: UserSummary;
  catalog: Badge[];
  onClose: () => void;
  onChange: () => void;
}) {
  const owned = useFetch(user.username, getUserBadges);
  const [editing, setEditing] = useState<string | null>(null); // tipo do selo com o formulário aberto

  const ownedByType = new Map((owned.data ?? []).map((b) => [b.type, b]));

  const afterSave = () => {
    setEditing(null);
    owned.reload();
    onChange();
  };

  return (
    <div>
      <div className="flex items-center gap-3 rounded-lg bg-surface ring-1 ring-foreground/5 p-3">
        <Avatar name={user.name} username={user.username} avatar={user.avatar} size="md" />
        <div className="min-w-0 flex-1">
          <Link href={`/u/${user.username}`} className="block truncate font-medium hover:text-brand-orange">{user.name}</Link>
          <p className="truncate text-xs text-brand-slate">@{user.username}</p>
        </div>
        <button onClick={onClose} aria-label="Escolher outra pessoa" title="Escolher outra pessoa" className="p-2 text-brand-slate hover:text-foreground">
          <XIcon size={16} />
        </button>
      </div>

      {owned.error ? (
        <div className="mt-6"><ErrorMessage error={owned.error} onRetry={owned.reload} /></div>
      ) : !owned.data ? (
        <Loading />
      ) : (
        <ul className="mt-6 grid sm:grid-cols-2 gap-2">
          {catalog.map((badge) => {
            const current = ownedByType.get(badge.type);
            const open = editing === badge.type;
            return (
              <li
                key={badge.type}
                className={`rounded-lg ring-1 transition-colors ${open ? "sm:col-span-2 ring-brand-orange/40 bg-surface" : current ? "ring-foreground/15 bg-surface" : "ring-foreground/5 hover:ring-foreground/15"}`}
              >
                <button
                  onClick={() => setEditing(open ? null : badge.type)}
                  aria-expanded={open}
                  className="w-full flex items-center gap-3 p-3 text-left"
                >
                  <BadgeIcon type={badge.type} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{badge.label}</span>
                    <span className="block text-xs text-brand-slate truncate">{current?.note ?? badge.description}</span>
                  </span>
                  {current && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-emerald">
                      <CheckIcon size={12} weight="bold" /> Tem
                    </span>
                  )}
                </button>
                {open && (
                  <BadgeForm username={user.username} badge={badge} current={current} onSaved={afterSave} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function BadgeForm({
  username,
  badge,
  current,
  onSaved,
}: {
  username: string;
  badge: Badge;
  current: Badge | undefined;
  onSaved: () => void;
}) {
  const [note, setNote] = useState(current?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível salvar. Tente novamente.");
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => awardBadge(username, badge.type, note));
      }}
      className="px-3 pb-3 flex flex-col gap-3"
    >
      <label className="flex flex-col gap-1.5">
        <span className="flex justify-between text-xs text-brand-slate">
          <span>Nota (opcional), aparece junto do selo</span>
          <span className="tabular-nums text-brand-slate/60">{note.length}/{NOTE_MAX}</span>
        </span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={NOTE_MAX}
          placeholder={badge.description}
          autoFocus
          className={input}
        />
      </label>
      {error && (
        <p role="alert" className="flex items-center gap-2 text-sm text-brand-crimson">
          <WarningIcon size={16} /> {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:bg-brand-btn/90 disabled:opacity-60 transition-colors"
        >
          {busy ? "Salvando…" : current ? "Salvar nota" : "Dar o selo"}
        </button>
        {current && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => revokeBadge(username, badge.type))}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm text-brand-crimson hover:bg-brand-crimson/10 disabled:opacity-60 transition-colors"
          >
            <TrashIcon size={14} /> Remover selo
          </button>
        )}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ conquistas */

function Achievements() {
  const awards = useFetch("1", fetchAchievementAwards);
  const [selected, setSelected] = useState<UserSummary | null>(null);
  const [revoking, setRevoking] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = async (id: number) => {
    setRevoking(id);
    setError(null);
    try {
      await revokeAchievement(id);
      awards.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível remover. Tente novamente.");
    } finally {
      setRevoking(null);
    }
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
      <div className="min-w-0">
        <SectionHeading title="Dar conquista de maior fã" />
        {selected ? (
          <SuperfanEditor key={selected.username} user={selected} onClose={() => setSelected(null)} onChange={awards.reload} />
        ) : (
          <UserPicker onPick={setSelected} />
        )}
      </div>

      <aside className="min-w-0">
        <SectionHeading title="Conquistas concedidas" count={awards.data?.length} />
        {error && (
          <p role="alert" className="mb-3 flex items-center gap-2 text-sm text-brand-crimson">
            <WarningIcon size={16} /> {error}
          </p>
        )}
        {!awards.data ? (
          awards.error ? <ErrorMessage error={awards.error} onRetry={awards.reload} /> : <Loading />
        ) : awards.data.length === 0 ? (
          <p className="text-sm text-brand-slate">Nenhuma conquista concedida ainda.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {awards.data.map(({ user, achievement }) => (
              <li key={achievement.id} className="flex items-center gap-3 py-2">
                <Avatar name={user.name} username={user.username} avatar={user.avatar} size="sm" />
                <Link href={`/u/${user.username}?tab=conquistas`} className="min-w-0 flex-1 group">
                  <span className="block truncate text-sm font-medium group-hover:text-brand-orange transition-colors">
                    {user.name}
                  </span>
                  <span className="block truncate text-xs text-brand-slate">
                    {achievementLevelLabel(achievement)} de{" "}
                    {achievement.person.username ? `@${achievement.person.username}` : achievement.person.name}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => remove(achievement.id)}
                  disabled={revoking === achievement.id}
                  aria-label={`Remover a conquista de ${user.name}`}
                  title="Remover conquista"
                  className="p-2 rounded-md text-brand-slate hover:text-brand-crimson hover:bg-brand-crimson/10 disabled:opacity-50 transition-colors"
                >
                  {revoking === achievement.id ? <CircleNotchIcon size={15} className="animate-spin" /> : <TrashIcon size={15} />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}

type SuperfanMode = "person" | "user";

function SuperfanEditor({ user, onClose, onChange }: { user: UserSummary; onClose: () => void; onChange: () => void }) {
  const owned = useFetch(user.username, getUserAchievements);
  const [mode, setMode] = useState<SuperfanMode>("person");
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState<PersonSummary | null>(null);
  const [fanOf, setFanOf] = useState<UserSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [revoking, setRevoking] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debounced = useDebouncedValue(query.trim(), 250);

  const personResults = useFetch(mode === "person" && debounced.length >= 2 ? debounced : null, searchPeople);
  const userResults = useFetch(mode === "user" && debounced.length >= 2 ? debounced : null, searchUsers);
  const results = mode === "person" ? personResults : userResults;

  const selected = mode === "person" ? person : fanOf;

  const switchMode = (next: SuperfanMode) => {
    setMode(next);
    setPerson(null);
    setFanOf(null);
    setQuery("");
    setError(null);
  };

  const grant = async () => {
    if (mode === "person" && !person) return;
    if (mode === "user" && !fanOf) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "person") {
        await awardSuperfan(user.username, String(person!.tmdbId));
      } else {
        await awardSuperfanUser(user.username, fanOf!.username);
      }
      setPerson(null);
      setFanOf(null);
      setQuery("");
      owned.reload();
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível conceder. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    setRevoking(id);
    setError(null);
    try {
      await revokeAchievement(id);
      owned.reload();
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível remover. Tente novamente.");
    } finally {
      setRevoking(null);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-3 rounded-lg bg-surface ring-1 ring-foreground/5 p-3">
        <Avatar name={user.name} username={user.username} avatar={user.avatar} size="md" />
        <div className="min-w-0 flex-1">
          <Link href={`/u/${user.username}`} className="block truncate font-medium hover:text-brand-orange">{user.name}</Link>
          <p className="truncate text-xs text-brand-slate">@{user.username}</p>
        </div>
        <button onClick={onClose} aria-label="Escolher outra pessoa" title="Escolher outra pessoa" className="p-2 text-brand-slate hover:text-foreground">
          <XIcon size={16} />
        </button>
      </div>

      <div className="mt-6">
        <p className="text-sm text-brand-slate">De quem essa pessoa é o maior fã?</p>

        <div role="tablist" aria-label="Tipo de ídolo" className="mt-3 inline-flex gap-0.5 rounded-md p-0.5 ring-1 ring-foreground/10">
          {(
            [
              { id: "person", label: "Pessoa do cinema" },
              { id: "user", label: "Usuário do Nitrate" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={mode === t.id}
              onClick={() => switchMode(t.id)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${mode === t.id ? "bg-surface text-foreground shadow-sm" : "text-brand-slate hover:text-foreground"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {selected ? (
          <div className="mt-3 flex items-center gap-3 rounded-lg ring-1 ring-amber-300/35 bg-gradient-to-br from-amber-300/10 to-surface p-3">
            {mode === "person" ? (
              <PersonPhoto name={person!.name} profilePath={person!.profilePath} sizes="56px" className="w-14" />
            ) : (
              <Avatar name={fanOf!.name} username={fanOf!.username} avatar={fanOf!.avatar} size="md" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{mode === "person" ? person!.name : fanOf!.name}</p>
              {mode === "person" ? (
                person!.knownFor.length > 0 && <p className="truncate text-xs text-brand-slate">{person!.knownFor.join(" · ")}</p>
              ) : (
                <p className="truncate text-xs text-brand-slate">@{fanOf!.username}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => (mode === "person" ? setPerson(null) : setFanOf(null))}
              className="text-xs text-brand-slate hover:text-foreground"
            >
              Trocar
            </button>
          </div>
        ) : (
          <>
            <div className="mt-3">
              <SearchInput
                autoFocus
                value={query}
                onChange={setQuery}
                pending={results.loading}
                label={mode === "person" ? "Buscar ator ou diretor" : "Buscar usuário do Nitrate"}
                placeholder={mode === "person" ? "Buscar pelo nome" : "Buscar pelo nome ou @"}
              />
            </div>
            {debounced.length >= 2 && (
              <div className="mt-3">
                {!results.data ? (
                  results.error ? <ErrorMessage error={results.error} onRetry={results.reload} /> : <Loading />
                ) : results.data.length === 0 ? (
                  <p className="py-4 text-sm text-brand-slate">Ninguém encontrado com “{debounced}”.</p>
                ) : (
                  <ul className="flex flex-col">
                    {mode === "person"
                      ? (personResults.data ?? []).map((p) => (
                          <li key={p.tmdbId}>
                            <button
                              onClick={() => setPerson(p)}
                              className="w-full flex items-center gap-3 rounded-md px-2 py-2 -mx-2 text-left hover:bg-surface transition-colors"
                            >
                              <PersonPhoto name={p.name} profilePath={p.profilePath} sizes="36px" className="w-9" />
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium">{p.name}</span>
                                {p.knownFor.length > 0 && (
                                  <span className="block truncate text-xs text-brand-slate">{p.knownFor.join(" · ")}</span>
                                )}
                              </span>
                            </button>
                          </li>
                        ))
                      : (userResults.data ?? []).map((u) => (
                          <li key={u.username}>
                            <button
                              onClick={() => setFanOf(u)}
                              className="w-full flex items-center gap-3 rounded-md px-2 py-2 -mx-2 text-left hover:bg-surface transition-colors"
                            >
                              <Avatar name={u.name} username={u.username} avatar={u.avatar} size="sm" />
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium">{u.name}</span>
                                <span className="block truncate text-xs text-brand-slate">@{u.username}</span>
                              </span>
                            </button>
                          </li>
                        ))}
                  </ul>
                )}
              </div>
            )}
            {debounced.length < 2 && (
              <p className="mt-3 text-sm text-brand-slate/70">
                {mode === "person"
                  ? "Encontre a pessoa e dê a conquista “Maior fã” de carteirinha."
                  : "Encontre a conta e dê a conquista de maior fã de @alguém."}
              </p>
            )}
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-brand-crimson">
            <WarningIcon size={16} /> {error}
          </p>
        )}

        <div className="mt-5">
          <button
            type="button"
            onClick={grant}
            disabled={!selected || busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-btn text-brand-btn-text text-sm font-semibold hover:bg-brand-btn/90 disabled:opacity-60 transition-colors"
          >
            <CrownIcon size={15} weight="fill" /> {busy ? "Concedendo…" : "Dar a conquista de maior fã"}
          </button>
        </div>
      </div>

      <div className="mt-8">
        <p className="text-xs font-bold tracking-[0.15em] uppercase text-brand-slate/60">Conquistas de @{user.username}</p>
        {!owned.data ? (
          owned.error ? <ErrorMessage error={owned.error} onRetry={owned.reload} /> : <Loading />
        ) : owned.data.length === 0 ? (
          <p className="mt-3 text-sm text-brand-slate">Ainda não tem nenhuma.</p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-foreground/5">
            {flattenAchievements(owned.data).map((achievement) => {
              const subjectIsUser = Boolean(achievement.person.username);
              return (
                <li key={achievement.id} className="flex items-center gap-3 py-2.5">
                  {subjectIsUser ? (
                    <Avatar
                      name={achievement.person.name}
                      username={achievement.person.username!}
                      avatar={achievement.person.avatar}
                      size="sm"
                    />
                  ) : (
                    <PersonPhoto
                      name={achievement.person.name}
                      profilePath={achievement.person.profilePath}
                      sizes="36px"
                      className={`w-9 ${achievement.hidden ? "opacity-40" : ""}`}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-medium ${achievement.hidden ? "opacity-50" : ""}`}>
                      {subjectIsUser ? `@${achievement.person.username}` : achievement.person.name}
                    </p>
                    <p className="text-xs text-brand-slate">
                      {achievementLevelLabel(achievement)}
                      {achievement.films > 0 ? ` · ${achievement.films} filmes` : ""}
                      {achievement.hidden ? " · fora do perfil" : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(achievement.id)}
                    disabled={revoking === achievement.id}
                    aria-label={`Remover a conquista de ${achievement.person.name}`}
                    title="Remover conquista"
                    className="p-2 rounded-md text-brand-slate hover:text-brand-crimson hover:bg-brand-crimson/10 disabled:opacity-50 transition-colors"
                  >
                    {revoking === achievement.id ? <CircleNotchIcon size={15} className="animate-spin" /> : <TrashIcon size={15} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ comum */

/* ------------------------------------------------------------------ denúncias */

const REPORT_TARGETS: Record<ReportTarget, string> = {
  USER: "Perfil",
  REVIEW: "Review",
  SERIES_REVIEW: "Registro de série",
  REVIEW_COMMENT: "Comentário em review",
  SERIES_REVIEW_COMMENT: "Comentário em registro de série",
  LIST: "Lista",
  LIST_COMMENT: "Comentário em lista",
};

const REPORT_STATUS: Record<AdminReport["status"], string> = {
  OPEN: "Aberta",
  DISMISSED: "Dispensada",
  REMOVED: "Conteúdo removido",
};

function Reports({ onChange }: { onChange: () => void }) {
  const [all, setAll] = useState(false);
  const reports = useFetch(all, fetchReports);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <SectionHeading title={all ? "Todas as denúncias" : "Denúncias abertas"} count={reports.data?.length} />
        <button onClick={() => setAll((a) => !a)} className="text-sm text-brand-slate hover:text-foreground underline underline-offset-4">
          {all ? "Só as abertas" : "Ver também as resolvidas"}
        </button>
      </div>
      <p className="-mt-2 mb-6 text-sm text-brand-slate">
        As lojas de apps pedem que o conteúdo que viola os termos saia em até 24 horas. Denúncias do mesmo conteúdo são
        resolvidas juntas.
      </p>
      {!reports.data ? (
        reports.error ? <ErrorMessage error={reports.error} onRetry={reports.reload} /> : <Loading />
      ) : reports.data.length === 0 ? (
        <p className="py-12 text-center text-sm text-brand-slate">{all ? "Nenhuma denúncia ainda." : "Nenhuma denúncia esperando revisão."}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {reports.data.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              onResolved={() => {
                reports.reload();
                onChange();
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function ReportCard({ report, onResolved }: { report: AdminReport; onResolved: () => void }) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reason = REPORT_REASONS.find((r) => r.id === report.reason)?.label ?? report.reason;
  const removeLabel = report.type === "USER" ? "Limpar perfil" : "Remover conteúdo";

  const resolve = async (action: (id: number) => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action(report.id);
      onResolved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível agora.");
      setBusy(false);
    }
  };

  return (
    <li className="rounded-lg bg-surface ring-1 ring-foreground/5 p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="px-2 py-0.5 rounded bg-surface-strong font-medium text-foreground">{REPORT_TARGETS[report.type]}</span>
        <span className="font-medium text-brand-crimson">{reason}</span>
        <span className="text-brand-slate/70">{timeAgo(report.createdAt)}</span>
        {report.status !== "OPEN" && <span className="ml-auto text-brand-slate">{REPORT_STATUS[report.status]}</span>}
      </div>

      <p className="mt-3 text-sm text-brand-slate">
        <Link href={`/u/${report.reporter.username}`} className="text-foreground hover:text-brand-orange">@{report.reporter.username}</Link>
        {" denunciou "}
        <Link href={`/u/${report.reportedUser.username}`} className="text-foreground hover:text-brand-orange">@{report.reportedUser.username}</Link>
      </p>

      {report.snapshot && (
        <blockquote className="mt-3 pl-3 border-l-2 border-foreground/15 text-sm leading-relaxed text-foreground/85 whitespace-pre-line break-words">
          {report.snapshot}
        </blockquote>
      )}
      {report.details && (
        <p className="mt-3 text-sm text-brand-slate">
          <span className="text-foreground/70">Detalhes:</span> {report.details}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {report.path && (
          <Link href={report.path} target="_blank" className="text-sm text-brand-slate hover:text-foreground underline underline-offset-4 mr-auto">
            Abrir no site
          </Link>
        )}
        {report.status === "OPEN" && (
          <>
            <button
              onClick={() => resolve(dismissReport)}
              disabled={busy}
              className="px-3 py-1.5 rounded-md border border-foreground/15 text-xs font-medium hover:bg-surface-strong disabled:opacity-60 transition-colors"
            >
              Dispensar
            </button>
            {confirmRemove ? (
              <button
                onClick={() => resolve(removeReportedContent)}
                disabled={busy}
                className="px-3 py-1.5 rounded-md bg-brand-crimson text-background text-xs font-semibold hover:bg-brand-crimson/90 disabled:opacity-60 transition-colors"
              >
                {busy ? "Removendo…" : `Confirmar: ${removeLabel.toLowerCase()}`}
              </button>
            ) : (
              <button
                onClick={() => setConfirmRemove(true)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-brand-crimson/40 text-xs font-medium text-brand-crimson hover:bg-brand-crimson/10 disabled:opacity-60 transition-colors"
              >
                <TrashIcon size={13} /> {removeLabel}
              </button>
            )}
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-brand-crimson">{error}</p>}
    </li>
  );
}

function Loading() {
  return (
    <div className="py-16 flex justify-center text-brand-slate/40">
      <CircleNotchIcon size={28} className="animate-spin" />
    </div>
  );
}

function ErrorMessage({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const forbidden = error instanceof ApiError && (error.status === 403 || error.status === 401);
  return (
    <div className="py-8 text-center text-sm text-brand-slate">
      <p>
        {forbidden
          ? "A API não reconheceu esta conta como admin. Confira o ADMIN_EMAILS no backend."
          : "Não foi possível carregar."}
      </p>
      {!forbidden && (
        <button onClick={onRetry} className="mt-2 text-foreground underline underline-offset-4">
          Tentar de novo
        </button>
      )}
    </div>
  );
}

const numberFormatter = new Intl.NumberFormat("pt-BR");

function fmt(n: number): string {
  return numberFormatter.format(n);
}

/** porcentagem inteira, 0 se não há total */
function share(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

const decimalFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** "3,5" */
function decimal(n: number): string {
  return decimalFormatter.format(n);
}

/** "20 nov." a partir de "2026-11-20" (sem converter fuso, é só uma data) */
function dayLabel(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}
