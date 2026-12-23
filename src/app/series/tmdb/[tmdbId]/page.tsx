import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { lookupOrNull } from "@/lib/seo";
import type { Series } from "@/types/series";
import { seriesHref } from "@/utils/series-link";
import TmdbSeriesRedirect from "./bridge";

type Props = { params: Promise<{ tmdbId: string }> };

// só aparece para séries fora do catálogo (ou com a API fora do ar): uma tela de carregamento, fora da busca
export const metadata: Metadata = { robots: { index: false } };

/**
 * Série do TMDB: se ela já está no catálogo, o servidor responde 308 para /series/{slug} (sem a tela de
 * carregamento, que o Google conta como soft 404). Como nos filmes, o servidor só consulta e quem
 * importa é a ponte, no navegador, dentro dos limites do backend.
 */
export default async function Page({ params }: Props) {
  const { tmdbId } = await params;
  if (!/^[1-9]\d{0,9}$/.test(tmdbId)) notFound();
  const series = await lookupOrNull<Series>(`/series/lookup/tmdb/${tmdbId}`);
  if (series?.slug) permanentRedirect(seriesHref(series));
  return <TmdbSeriesRedirect />;
}
