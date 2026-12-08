import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { fetchPublicOrNotFound } from "@/lib/seo";
import type { Series } from "@/types/series";
import { seriesHref } from "@/utils/series-link";
import TmdbSeriesRedirect from "./bridge";

type Props = { params: Promise<{ tmdbId: string }> };

// só aparece quando o redirect no servidor falha (API fora do ar): uma tela de carregamento, fora da busca
export const metadata: Metadata = { robots: { index: false } };

/**
 * Série do TMDB: o backend importa (na primeira vez) e o servidor já responde 308 para /series/{slug},
 * em vez de uma tela de carregamento que redireciona pelo navegador (que o Google conta como soft 404).
 * Com a API fora do ar ou lenta, a ponte no navegador tenta de novo.
 */
export default async function Page({ params }: Props) {
  const { tmdbId } = await params;
  if (!/^[1-9]\d{0,9}$/.test(tmdbId)) notFound();
  const series = await fetchPublicOrNotFound<Series>(`/series/tmdb/${tmdbId}`);
  if (series?.slug) permanentRedirect(seriesHref(series));
  return <TmdbSeriesRedirect />;
}
