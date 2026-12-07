import Image from "next/image";
import { ArrowSquareOutIcon, EyeIcon, HeartIcon } from "@phosphor-icons/react";
import type { MovieStats, WatchProvider, WatchProviders } from "@/lib/services/movie-service";
import { logoUrl } from "@/utils/poster";
import { RatingMeter, formatScore } from "./ui/rating-meter";

// faixas da distribuição: cada uma junta a nota cheia e a meia abaixo dela ("4" = 3,5 e 4,0)
const RATING_BANDS = [5, 4, 3, 2, 1].map((n) => ({
  label: String(n),
  keys: [(n - 0.5).toFixed(1), n.toFixed(1)],
}));

/** nota média no Nitrate, com a distribuição em faixas horizontais */
export function NitrateRating({ stats }: { stats: MovieStats }) {
  const bands = RATING_BANDS.map((band) => ({
    ...band,
    count: band.keys.reduce((sum, k) => sum + (stats.ratingDistribution[k] ?? 0), 0),
  }));
  const total = Math.max(1, stats.ratingsCount);

  return (
    <div className="rounded-md border border-foreground/10 p-5">
      <span className="text-xs uppercase tracking-[0.14em] text-brand-slate">Nota no Nitrate</span>

      {stats.averageRating === null ? (
        <p className="mt-3 text-sm text-brand-slate/70">
          {stats.watchedCount > 0
            ? `${stats.watchedCount} ${stats.watchedCount === 1 ? "pessoa registrou" : "pessoas registraram"}, sem nota ainda.`
            : "Ninguém avaliou ainda. Seja a primeira nota."}
        </p>
      ) : (
        <>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-5xl font-bold tracking-tighter leading-none tabular-nums">{formatScore(stats.averageRating)}</span>
            <span className="text-sm text-brand-slate">/5</span>
          </div>
          <RatingMeter value={stats.averageRating} className="mt-3 h-1.5" />

          <ul className="mt-5 flex flex-col gap-1.5" aria-label="Distribuição das notas">
            {bands.map((band) => (
              <li
                key={band.label}
                title={`${band.count} ${band.count === 1 ? "pessoa" : "pessoas"}`}
                className="grid grid-cols-[12px_1fr_28px] items-center gap-2.5 text-xs text-brand-slate tabular-nums"
              >
                <span>{band.label}</span>
                <span className="h-1 rounded-full bg-foreground/5 overflow-hidden">
                  <span
                    className="block h-full rounded-full bg-brand-slate/60"
                    style={{ width: `${(band.count / total) * 100}%` }}
                  />
                </span>
                <span className="text-right">{band.count > 0 ? `${Math.round((band.count / total) * 100)}%` : "–"}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* quem passou por aqui */}
      <div className="mt-5 pt-4 border-t border-foreground/10 flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-slate whitespace-nowrap">
        <span className="flex items-center gap-1.5">
          <EyeIcon size={14} className="text-brand-emerald" />
          {stats.watchedCount} {stats.watchedCount === 1 ? "assistiu" : "assistiram"}
        </span>
        <span className="flex items-center gap-1.5">
          <HeartIcon size={14} className="text-brand-orange" />
          {stats.likesCount} {stats.likesCount === 1 ? "curtiu" : "curtiram"}
        </span>
        {stats.averageRating !== null && (
          <span className="ml-auto">{stats.ratingsCount} {stats.ratingsCount === 1 ? "nota" : "notas"}</span>
        )}
      </div>
    </div>
  );
}

export interface Fact {
  label: string;
  value: React.ReactNode;
}

/**
 * Ficha técnica e onde assistir lado a lado, separadas por uma linha fina. `providers` indefinido
 * é a disponibilidade ainda carregando. A atribuição à JustWatch é exigida pelos termos do TMDB.
 */
export function FactsAndWhereToWatch({ facts, providers, subject = "este filme" }: {
  facts: Fact[];
  providers: WatchProviders | undefined;
  subject?: string;
}) {
  // o link vem do TMDB pela API: só abre se for https (nada de javascript: ou data:)
  const link = providers?.link?.startsWith("https://") ? providers.link : null;

  return (
    <section className="mt-12">
      <div className={`grid gap-10 ${facts.length > 0 ? "sm:grid-cols-[1fr_1px_1fr]" : ""}`}>
        {facts.length > 0 && (
          <>
            <div>
              <h2 className="text-[15px] font-medium text-foreground/90 mb-3">Ficha técnica</h2>
              <dl className="grid grid-cols-[max-content_1fr] gap-x-6 text-sm">
                {facts.map((fact) => (
                  <div key={fact.label} className="contents">
                    <dt className="py-2 text-brand-slate/70">{fact.label}</dt>
                    <dd className="py-2 text-foreground/90 min-w-0">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <span aria-hidden="true" className="hidden sm:block bg-foreground/10" />
          </>
        )}

        <div>
          <h2 className="text-[15px] font-medium text-foreground/90 mb-3">Onde assistir</h2>
          {providers ? <Services providers={providers} subject={subject} /> : <p className="py-2 text-sm text-brand-slate">Carregando…</p>}
        </div>
      </div>

      <div className="mt-8 pt-4 border-t border-foreground/10 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-brand-slate/50">No Brasil · disponibilidade fornecida pela JustWatch</span>
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-brand-blue hover:underline underline-offset-4"
          >
            Ver links para assistir <ArrowSquareOutIcon size={13} />
          </a>
        )}
      </div>
    </section>
  );
}

type Mode = keyof Omit<WatchProviders, "link">;

interface Service {
  provider: WatchProvider;
  modes: Mode[];
}

/** cada serviço uma vez, com tudo o que dá para fazer nele (Amazon Video: aluguel e compra) */
function byProvider(providers: WatchProviders): Service[] {
  const services = new Map<number, Service>();
  for (const mode of ["streaming", "free", "rent", "buy"] as const) {
    for (const provider of providers[mode]) {
      const service = services.get(provider.id) ?? { provider, modes: [] };
      service.modes.push(mode);
      services.set(provider.id, service);
    }
  }
  return [...services.values()];
}

/** assinatura e grátis com o nome de cada serviço; aluguel e compra numa linha só */
function Services({ providers, subject }: { providers: WatchProviders; subject: string }) {
  const services = byProvider(providers);
  if (services.length === 0) {
    return <p className="py-2 text-sm text-brand-slate/70">Não encontramos {subject} em nenhum serviço no Brasil no momento.</p>;
  }
  const included = services.filter((s) => s.modes.includes("streaming") || s.modes.includes("free"));
  const paid = services.filter((s) => !included.includes(s));
  const paidModes = new Set(paid.flatMap((s) => s.modes));
  const includedLabel = included.every((s) => s.modes.includes("free")) ? "Grátis" : "Na assinatura";
  const paidLabel = paidModes.has("rent") && paidModes.has("buy") ? "Aluguel ou compra" : paidModes.has("rent") ? "Aluguel" : "Compra";

  return (
    <div className="flex flex-col gap-5 pt-2">
      {included.length > 0 && (
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-brand-emerald/80 mb-2.5">{includedLabel}</p>
          <ul className="flex flex-col gap-2.5">
            {included.map(({ provider }) => (
              <li key={provider.id} className="flex items-center gap-3 text-sm text-foreground/90">
                <ProviderLogo provider={provider} />
                {provider.name}
              </li>
            ))}
          </ul>
        </div>
      )}
      {paid.length > 0 && (
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-brand-slate/70 mb-2.5">{paidLabel}</p>
          <div className="flex items-center gap-3">
            <span className="flex shrink-0 gap-1.5">
              {paid.map(({ provider }) => (
                <ProviderLogo key={provider.id} provider={provider} />
              ))}
            </span>
            <span className="text-sm text-brand-slate">{paid.map((s) => s.provider.name).join(", ")}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function ProviderLogo({ provider }: { provider: WatchProvider }) {
  const src = logoUrl(provider.logoPath);
  return src ? (
    <Image src={src} alt="" title={provider.name} width={32} height={32} className="w-8 h-8 shrink-0 rounded-lg object-cover" />
  ) : (
    <span className="w-8 h-8 shrink-0 rounded-lg bg-foreground/10" />
  );
}
