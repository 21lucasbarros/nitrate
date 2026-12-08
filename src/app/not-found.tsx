import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/header";

export const metadata: Metadata = { title: "Página não encontrada" };

// endereço que não existe, ou filme, série, pessoa ou franquia que a API não conhece: sai com o status 404
export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      <main className="pt-48 pb-24 px-6 text-center">
        <h1 className="font-serif text-3xl font-semibold">Página não encontrada.</h1>
        <p className="mt-3 text-brand-slate">O endereço pode estar errado ou o conteúdo não existe mais.</p>
        <Link href="/movies" className="inline-block mt-6 text-brand-blue hover:underline">
          Ver todos os filmes
        </Link>
      </main>
    </div>
  );
}
