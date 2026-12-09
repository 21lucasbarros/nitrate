import type { Metadata } from "next";
import { OPEN_GRAPH_BASE } from "@/lib/brand";

const description = "As principais franquias do cinema no Nitrate: todos os filmes de cada saga, os universos compartilhados e os spin-offs.";

export const metadata: Metadata = {
  title: "Franquias",
  description,
  alternates: { canonical: "/franquias" },
  openGraph: { ...OPEN_GRAPH_BASE, title: "Franquias no Nitrate", description, url: "/franquias", images: ["/opengraph-image"] },
};

export default function FranchisesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
