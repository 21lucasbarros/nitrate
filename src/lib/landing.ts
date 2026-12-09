import { cachedFetcher } from "@/lib/cache";
import { getTopRatedMovies, getTrendingMovies } from "@/lib/services/movie-service";
import { getFeaturedReviews, getRecentReviews } from "@/lib/services/review-service";
import type { MovieReview } from "@/lib/types/review";

// dados da landing (hero, reviews em destaque e CTA), com cache para as seções não repetirem a busca

// pôsteres de reserva, para as faixas nunca ficarem vazias (API fora do ar, comunidade ainda pequena)
export const FALLBACK_POSTERS = [
  "/Ae0pbv4E6YfqfN3UjKWIfQSzP9v.jpg",
  "/lzyh1lsD4Qaid6bG5zk57Y3bEM.jpg",
  "/y5ibL0vFnzsRiIHosw0WOfHtIj1.jpg",
  "/rFHzJrkO1kNIezb6rFog5oCJUEn.jpg",
  "/is1U9n0e9ofg50U1T7p2WZuIwiO.jpg",
  "/zNAw7jK8bwCK56rIW676pdgkwhd.jpg",
  "/AvMietG6xuobpSSdmVnKuTjv4bL.jpg",
];

// os filmes das faixas vêm da própria comunidade: em alta e mais bem avaliados
export const fetchLandingPosters = cachedFetcher(async () => {
  const [trending, topRated] = await Promise.all([
    getTrendingMovies().catch(() => []),
    getTopRatedMovies().catch(() => []),
  ]);
  const paths = [...trending, ...topRated].map((m) => m.posterPath).filter((p): p is string => Boolean(p));
  return [...new Set([...paths, ...FALLBACK_POSTERS])];
}, 10 * 60 * 1000);

/**
 * Palavrões pesados, no texto já normalizado (minúsculo, sem acento e sem letra repetida: "caralhooo" → "caralho").
 * Os radicais pegam as variações ("filmaralhaço", "porradaria"...); "baralho" e "computador" passam.
 */
const PROFANITY =
  /(?<!b)aralh|\bcrl\b|\bkrl\b|\bpor+a\b|\bpqp\b|\bput[ao]s?\b|\bputaria|\bfdp\b|\bvsf\b|\btnc\b|\bfod[aeiu]|\bfud[eiu]|\bmerd|\bbucet|\bcu\b|\bcuzao|\barrombad|\bpiroc|\bcacete|\bbosta|\bviad[ao]|\bdesgracad/;

function normalized(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/(\p{L})\1+/gu, "$1");
}

/**
 * O que pode aparecer na landing, que é a cara do site para quem chega pela busca: review com texto, sem
 * spoiler e sem palavrão pesado. Só vale aqui; nas páginas dos filmes as reviews aparecem como foram escritas.
 */
export function fitsLanding(review: MovieReview): boolean {
  return !!review.text?.trim() && !review.spoiler && !PROFANITY.test(normalized(review.text));
}

// quando o filtro tira reviews em destaque, completa com reviews recentes bem avaliadas e com algo a dizer
const FEATURED_COUNT = 3;
const MIN_FILL_RATING = 3.5;
const MIN_FILL_LENGTH = 80;

export const fetchFeaturedReviews = cachedFetcher(async () => {
  const featured = (await getFeaturedReviews()).filter(fitsLanding);
  if (featured.length >= FEATURED_COUNT) return featured;

  const recent = await getRecentReviews(20).catch((): MovieReview[] => []);
  const fill = recent.filter(
    (review) =>
      fitsLanding(review) &&
      (review.rating ?? 0) >= MIN_FILL_RATING &&
      review.text!.trim().length >= MIN_FILL_LENGTH &&
      !featured.some((chosen) => chosen.id === review.id),
  );
  return [...featured, ...fill].slice(0, FEATURED_COUNT);
}, 10 * 60 * 1000);
