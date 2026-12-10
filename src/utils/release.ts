import type { Movie } from "@/types/movie";
import type { Series } from "@/types/series";
import { todayIso } from "./format";

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_YEAR_MONTH_RE = /^(\d{4})-(\d{2})$/;
const UNRELEASED_SERIES_STATUSES = new Set(["Planned", "In Production"]);

export interface ParsedIsoDate {
  year: number;
  month: number;
  day: number;
  iso: string;
}

/**
 * Valida uma data completa `yyyy-mm-dd` sem passar por `new Date(iso)` (que interpreta como UTC e pode
 * deslocar 1 dia em fusos negativos como o do Brasil). Datas incompletas ou inválidas devolvem null.
 */
export function parseIsoDate(value: string | null | undefined): ParsedIsoDate | null {
  if (!value) return null;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day, iso: `${match[1]}-${match[2]}-${match[3]}` };
}

/** Valida uma data parcial `yyyy-mm` (ex.: mês futuro sem dia confirmado). */
function parseYearMonth(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = ISO_YEAR_MONTH_RE.exec(value.trim());
  if (!match) return null;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return `${match[1]}-${match[2]}`;
}

export interface ReleaseInfo {
  released?: boolean;
  releaseDate?: string | null;
  year?: number | null;
  status?: string | null;
}

/**
 * Classifica se um título ainda não estreou usando os dados mais confiáveis disponíveis:
 * 1. Data completa válida (`yyyy-mm-dd`) comparada ao dia local (`todayIso`).
 * 2. Sem data completa: respeita `released === false` do backend, depois data parcial futura
 *    (`yyyy-mm`), ano futuro ou status de série anunciada/em produção.
 * 3. Sem informação suficiente, não marca como não lançado (`false`).
 */
export function isUpcomingRelease(info: ReleaseInfo, today = todayIso()): boolean {
  const fullDate = parseIsoDate(info.releaseDate);
  if (fullDate) return fullDate.iso > today;

  if (info.released === false) return true;

  const yearMonth = parseYearMonth(info.releaseDate);
  if (yearMonth) return yearMonth > today.slice(0, 7);

  if (info.year != null) {
    const currentYear = Number(today.slice(0, 4));
    if (info.year > currentYear) return true;
  }

  if (info.status && UNRELEASED_SERIES_STATUSES.has(info.status)) return true;

  return false;
}

export function isMovieUpcoming(
  movie: Pick<Movie, "released" | "releaseDate" | "releaseYear">,
  today = todayIso(),
): boolean {
  return isUpcomingRelease(
    { released: movie.released, releaseDate: movie.releaseDate, year: movie.releaseYear },
    today,
  );
}

export function isSeriesUpcoming(
  series: Pick<Series, "released" | "firstAirDate" | "firstAirYear" | "status">,
  today = todayIso(),
): boolean {
  return isUpcomingRelease(
    { released: series.released, releaseDate: series.firstAirDate, year: series.firstAirYear, status: series.status },
    today,
  );
}

/** "15/03/2027" a partir de "2027-03-15", ou null quando não há data completa válida. */
export function formatReleaseDate(isoDate: string | null | undefined): string | null {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return null;
  return `${String(parsed.day).padStart(2, "0")}/${String(parsed.month).padStart(2, "0")}/${parsed.year}`;
}

/** "Estreia em 15/03/2027" quando há data confiável, ou "Estreia em breve" sem data completa. */
export function upcomingReleaseLabel(isoDate: string | null | undefined): string {
  const formatted = formatReleaseDate(isoDate);
  return formatted ? `Estreia em ${formatted}` : "Estreia em breve";
}

/**
 * Separa títulos já lançados dos que ainda não estrearam, preservando a ordem relativa
 * dentro de cada grupo.
 */
export function partitionByRelease<T>(items: T[], isUpcoming: (item: T) => boolean): {
  released: T[];
  upcoming: T[];
} {
  const released: T[] = [];
  const upcoming: T[] = [];
  for (const item of items) {
    if (isUpcoming(item)) upcoming.push(item);
    else released.push(item);
  }
  return { released, upcoming };
}
