import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { lookupOrNull } from "@/lib/seo";
import type { Movie } from "@/types/movie";
import { filmHref } from "@/utils/movie-link";
import TmdbMovieRedirect from "./bridge";

type Props = { params: Promise<{ tmdbId: string }> };

// só aparece para filmes fora do catálogo (ou com a API fora do ar): uma tela de carregamento, fora da busca
export const metadata: Metadata = { robots: { index: false } };

/**
 * Filme do TMDB: se ele já está no catálogo, o servidor responde 308 para /film/{slug}, em vez de uma
 * tela de carregamento que redireciona pelo navegador (que o Google conta como soft 404).
 * O servidor só consulta, nunca importa: robôs que pedem ids em massa, sem rodar JavaScript, faziam o
 * catálogo crescer milhares de filmes por hora. Quem importa é a ponte, no navegador de quem abriu
 * o link, dentro do limite da conta ou do orçamento sem login do backend.
 */
export default async function Page({ params }: Props) {
  const { tmdbId } = await params;
  if (!/^[1-9]\d{0,9}$/.test(tmdbId)) notFound();
  const movie = await lookupOrNull<Movie>(`/movies/lookup/tmdb/${tmdbId}`);
  if (movie) permanentRedirect(filmHref(movie));
  return <TmdbMovieRedirect />;
}
