import type { AnnualRetrospective, MonthCount } from "./types/retrospective";

// Regras da retrospectiva anual usadas pela página e pelas imagens dos Stories

export const YEAR_PATTERN = /^\d{4}$/;

/** as imagens da retrospectiva anual, na ordem em que aparecem para compartilhar */
export const ANNUAL_CARDS = ["resumo", "favoritos", "destaques", "meses"] as const;
export type AnnualCard = (typeof ANNUAL_CARDS)[number];

export const ANNUAL_CARD_LABELS: Record<AnnualCard, string> = {
  resumo: "Resumo",
  favoritos: "Favoritos",
  destaques: "Destaques",
  meses: "Mês a mês",
};

export function isAnnualCard(value: string | null): value is AnnualCard {
  return (ANNUAL_CARDS as readonly string[]).includes(value ?? "");
}

export function hasAnyEntry(retro: AnnualRetrospective): boolean {
  return retro.filmsCount > 0 || retro.seriesEntriesCount > 0;
}

/** só as imagens que têm o que mostrar: sem nota nem curtida não há favoritos, por exemplo */
export function availableCards(retro: AnnualRetrospective): AnnualCard[] {
  if (!hasAnyEntry(retro)) return [];
  return ANNUAL_CARDS.filter((card) => {
    if (card === "favoritos") return retro.favorites.length > 0;
    if (card === "destaques") return retro.favorites.length > 0 || retro.topSeries.length > 0;
    return true;
  });
}

/** o mês com mais registros (filmes e séries juntos); empate fica com o primeiro */
export function busiestMonth(months: MonthCount[]): MonthCount | null {
  let best: MonthCount | null = null;
  for (const m of months) {
    if (m.films + m.series > 0 && (!best || m.films + m.series > best.films + best.series)) best = m;
  }
  return best;
}

/**
 * "23 filmes e 4 registros de série", "1 filme": no mês, as séries contam registros (um episódio,
 * uma temporada ou a série inteira), não séries diferentes
 */
export function countsLabel(films: number, series: number): string {
  const parts = [];
  if (films > 0) parts.push(`${films} ${films === 1 ? "filme" : "filmes"}`);
  if (series > 0) parts.push(`${series} ${series === 1 ? "registro" : "registros"} de série`);
  return parts.join(" e ");
}
