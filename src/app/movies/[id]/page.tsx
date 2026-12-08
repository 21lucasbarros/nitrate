import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { fetchPublicOrNotFound } from "@/lib/seo";
import type { Movie } from "@/types/movie";
import { filmHref } from "@/utils/movie-link";
import LegacyMovieRedirect from "./bridge";

type Props = { params: Promise<{ id: string }> };

// só aparece quando o redirect no servidor falha (API fora do ar): uma tela de carregamento, fora da busca
export const metadata: Metadata = { robots: { index: false } };

/**
 * Endereço antigo (/movies/22): 308 no servidor para o novo (/film/superman-2025), que o Google segue
 * e troca no índice; filme inexistente dá 404. Com a API fora do ar, a ponte no navegador tenta de novo.
 */
export default async function Page({ params }: Props) {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  const movie = await fetchPublicOrNotFound<Movie>(`/movies/${id}`);
  if (movie?.slug) permanentRedirect(filmHref(movie));
  return <LegacyMovieRedirect />;
}
