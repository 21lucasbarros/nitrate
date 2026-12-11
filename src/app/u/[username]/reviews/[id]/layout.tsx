import type { Metadata } from "next";
import { OPEN_GRAPH_BASE } from "@/lib/brand";
import { describe, fetchForMetadata } from "@/lib/seo";
import type { MovieReview } from "@/lib/types/review";
import { starsText, toRating } from "@/utils/rating";
import { stripMarkup } from "@/utils/review-markup";
import { sameUsername } from "@/utils/username";

type Props = { params: Promise<{ username: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username, id } = await params;
  const review = /^\d+$/.test(id) ? await fetchForMetadata<MovieReview>(`/reviews/${id}`) : null;
  if (!review || !sameUsername(review.user.username, username)) {
    return { title: "Review não encontrada", robots: { index: false } };
  }

  const { movie, user } = review;
  const year = movie.releaseYear ? ` (${movie.releaseYear})` : "";
  const stars = review.rating !== null ? ` ${starsText(toRating(review.rating))}` : "";
  const title = `${user.name} sobre ${movie.title}${year}`;
  // texto com spoiler fica de fora da prévia, como na página
  const text = review.text && !review.spoiler ? stripMarkup(review.text) : null;
  const description = describe(text) ?? `${user.name} assistiu ${movie.title}${year}${stars} no Nitrate.`;
  const path = `/u/${user.username}/reviews/${review.id}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      type: "article",
      title: `${title}${stars}`,
      description,
      url: path,
      // a imagem vem do opengraph-image.tsx ao lado (cena, pôster e nota): um images aqui a substituiria
    },
    // card grande no X, como o do Letterboxd; a imagem vem do twitter-image.tsx
    twitter: { card: "summary_large_image", site: "@nitratebr", title: `${title}${stars}`, description },
  };
}

export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
