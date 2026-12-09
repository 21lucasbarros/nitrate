"use client";

import Link from "next/link";
import { CalendarBlankIcon, CircleNotchIcon } from "@phosphor-icons/react";

import Header from "@/app/components/header";
import { ReleaseCalendar, isUpcoming } from "@/app/components/release-calendar";
import { useAuth } from "@/lib/auth-context";
import { useFetch } from "@/lib/hooks/use-fetch";
import { getUserWatchlist } from "@/lib/services/user-service";

export default function CalendarPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      <main className="pt-28 sm:pt-32 pb-24 px-6 max-w-[1100px] mx-auto">
        <Calendar />
      </main>
    </div>
  );
}

function Calendar() {
  const auth = useAuth();
  const watchlist = useFetch(auth.status === "authenticated" ? auth.user.username : null, getUserWatchlist);

  if (auth.status !== "authenticated") return <Loading />;

  // séries ficam de fora: a watchlist delas não traz a data do próximo episódio
  const upcoming = watchlist.data?.filter((item) => isUpcoming(item.movie));

  return (
    <>
      <span className="text-xs font-bold tracking-[0.2em] uppercase text-brand-orange">Em breve</span>
      <h1 className="mt-2 text-4xl sm:text-5xl font-medium tracking-tight">Calendário.</h1>
      <p className="mt-2 text-brand-slate">Quando estreiam os filmes da sua watchlist, pela data de estreia no Brasil.</p>

      <div className="mt-10">
        {watchlist.error ? (
          <p className="py-12 text-center text-brand-slate">Não foi possível carregar o calendário.</p>
        ) : !upcoming ? (
          <Loading />
        ) : upcoming.length === 0 ? (
          <Empty hasWatchlist={(watchlist.data?.length ?? 0) > 0} />
        ) : (
          <ReleaseCalendar items={upcoming} />
        )}
      </div>
    </>
  );
}

function Empty({ hasWatchlist }: { hasWatchlist: boolean }) {
  return (
    <div className="flex flex-col items-center text-center py-12 rounded-md border border-dashed border-foreground/10">
      <CalendarBlankIcon size={40} weight="light" className="text-brand-slate/50" />
      <p className="mt-4 max-w-sm text-brand-slate">
        {hasWatchlist
          ? "Nenhum filme da sua watchlist está para estrear. Adicione os que ainda vão sair e eles aparecem aqui, com a data."
          : "Sua watchlist está vazia. Adicione os filmes que ainda vão sair e eles aparecem aqui, com a data de estreia."}
      </p>
      <Link href="/movies" className="mt-6 inline-block font-medium text-brand-orange hover:underline underline-offset-4">
        Explorar filmes
      </Link>
    </div>
  );
}

function Loading() {
  return (
    <div className="py-24 flex justify-center text-brand-slate/40">
      <CircleNotchIcon size={28} className="animate-spin" />
    </div>
  );
}
