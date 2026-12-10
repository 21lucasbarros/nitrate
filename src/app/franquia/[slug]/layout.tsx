import type { Metadata } from "next";
import { OPEN_GRAPH_BASE } from "@/lib/brand";
import { notFound, permanentRedirect } from "next/navigation";
import { describe, fetchPublicOrNotFound } from "@/lib/seo";
import type { Franchise } from "@/types/franchise";
import { franchiseHref } from "@/utils/franchise-link";
import { backdropUrl } from "@/utils/poster";

type Props = { params: Promise<{ slug: string }> };

// franquia inexistente dá 404 (não 200 com "não encontrada", que o Google conta como soft 404)
function getFranchise(slug: string) {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) notFound();
  return fetchPublicOrNotFound<Franchise>(`/franchises/${slug}`);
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

export default async function FranchiseLayout({ children, params }: Props & { children: React.ReactNode }) {
  // espera a franquia antes de começar a resposta, para o 404 sair como status (com o envio já começado, fica 200)
  const { slug } = await params;
  const franchise = await getFranchise(slug);
  // a coleção juntada a outra (Prometheus, Alien: Romulus) responde com a principal: vai para o endereço dela
  if (franchise && franchise.slug !== slug) permanentRedirect(franchiseHref(franchise));
  return children;
}
