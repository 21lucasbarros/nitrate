"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Header from "@/app/components/header";
import { ProfileView } from "@/app/u/[username]/page";
import { useAuth } from "@/lib/auth-context";

/**
 * Rota de teste visual: o perfil de verdade com o header de fundo transparente.
 * /teste-header usa o seu perfil (precisa estar logado); /teste-header/usuario abre o perfil de qualquer pessoa.
 * O usuário fica no caminho (e não em query string) para continuar lá ao trocar de aba do perfil.
 */
export default function TestHeaderPage() {
  return (
    <Suspense fallback={null}>
      <TestHeader />
    </Suspense>
  );
}

function TestHeader() {
  const params = useParams<{ username?: string[] }>();
  const { status, user } = useAuth();
  const username = params.username?.[0] || (status === "authenticated" ? user.username : null);

  if (username) return <ProfileView username={username} headerVariant="auto" />;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      <main className="pt-28 sm:pt-32 pb-24 px-6 max-w-[1100px] mx-auto">
        {status === "loading" ? (
          <p className="py-32 text-center text-brand-slate">Carregando…</p>
        ) : (
          <div className="py-32 text-center">
            <h1 className="text-2xl font-semibold">Teste do header transparente</h1>
            <p className="mt-3 text-brand-slate">
              Entre na sua conta para ver o seu perfil, ou abra <code className="text-foreground">/teste-header/usuario</code>.
            </p>
            <Link href="/sign-in" className="inline-block mt-6 text-brand-orange hover:underline underline-offset-4">
              Entrar
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
