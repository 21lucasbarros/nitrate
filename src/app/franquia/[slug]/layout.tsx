import type { Metadata } from "next";
import { OPEN_GRAPH_BASE } from "@/lib/brand";
import { describe, fetchForMetadata } from "@/lib/seo";
import type { Franchise } from "@/types/franchise";
import { franchiseHref } from "@/utils/franchise-link";
import { backdropUrl } from "@/utils/poster";

type Props = { params: Promise<{ slug: string }> };

function getFranchise(slug: string) {
  return /^[a-z0-9-]{1,120}$/.test(slug) ? fetchForMetadata<Franchise>(`/franchises/${slug}`) : Promise.resolve(null);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const franchise = await getFranchise(slug);
  if (!franchise) return { title: "Franquia não encontrada", robots: { index: false } };

  const titles = franchise.films.slice(0, 3).map((film) => film.title);
  const description =
    describe(franchise.overview) ??
    `Os ${franchise.films.length} filmes de ${franchise.name}${titles.length > 0 ? `, como ${titles.join(", ")}` : ""}, no Nitrate.`;
  const image = backdropUrl(franchise.backdropPath, "w1280");
  const path = franchiseHref(franchise);

  return {
    title: franchise.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      title: franchise.name,
      description,
      url: path,
      images: image ? [{ url: image, alt: franchise.name }] : undefined,
    },
    twitter: { card: "summary_large_image", title: franchise.name, description, images: image ? [image] : undefined },
  };
}

export default function FranchiseLayout({ children }: { children: React.ReactNode }) {
  return children;
}
