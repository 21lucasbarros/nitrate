import type { Metadata } from "next";
import { OPEN_GRAPH_BASE, SITE_URL } from "@/lib/brand";
import { describe } from "@/lib/seo";
import type { PersonDetail } from "@/types/person";
import { profileUrl } from "@/utils/poster";
import { personCanonicalHref } from "@/utils/person-link";
import { JsonLd } from "@/app/components/json-ld";
import { getPerson } from "./data";

// slug ("ben-stiller") ou, nos links antigos e para quem não tem slug, o id do TMDB.
// /person/7399 e /person/Ben-Stiller viram /person/ben-stiller no getPerson, antes de buscar
type Props = { params: Promise<{ slug: string }> };

// o slug minúsculo; sem slug (nome fora do alfabeto latino), o /person/{id} é o endereço dela, indexável,
// até o backend dar um slug a ela
function canonicalPath(person: PersonDetail): string {
  return personCanonicalHref(person) ?? `/person/${person.tmdbId}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const person = await getPerson(slug);
  if (!person) return { title: "Pessoa não encontrada", robots: { index: false } };

  const known = [...person.directed, ...person.acted].slice(0, 3).map((credit) => credit.title);
  const description =
    describe(person.biography) ??
    `Filmes de ${person.name}${known.length > 0 ? `, como ${known.join(", ")}` : ""}, no Nitrate.`;
  const photo = profileUrl(person.profilePath, "h632");
  const path = canonicalPath(person);

  return {
    title: person.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      type: "profile",
      title: person.name,
      description,
      url: path,
      images: photo ? [{ url: photo, alt: person.name }] : undefined,
    },
    twitter: { card: "summary", title: person.name, description, images: photo ? [photo] : undefined },
  };
}

export default async function PersonLayout({ children, params }: Props & { children: React.ReactNode }) {
  const { slug } = await params;
  const person = await getPerson(slug);
  return (
    <>
      {person && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Person",
            name: person.name,
            url: `${SITE_URL}${canonicalPath(person)}`,
            image: profileUrl(person.profilePath, "h632") ?? undefined,
            description: describe(person.biography, 300),
            birthDate: person.birthday ?? undefined,
            deathDate: person.deathday ?? undefined,
          }}
        />
      )}
      {children}
    </>
  );
}
