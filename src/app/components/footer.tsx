import Link from "next/link";
import Image from "next/image";
import { HeartIcon, InstagramLogoIcon, XLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { TMDB_NOTICE } from "@/lib/legal";
import { FooterSignUpLink } from "./footer-sign-up-link";

export default function Footer() {
  return (
    <footer className="bg-brand-charcoal text-foreground/50 py-10 sm:py-12 px-6 md:px-12 xl:px-24 border-t border-white/10 flex flex-col gap-8">
      <div className="flex flex-col md:flex-row justify-between items-center gap-8 md:gap-6 text-center md:text-left">
        <div className="text-xl sm:text-2xl font-bold tracking-tighter text-foreground uppercase flex items-center justify-center md:justify-start gap-1">
          Nitrate<div className="w-1.5 h-1.5 rounded-full bg-brand-orange mt-1"></div>
        </div>
        <div className="flex flex-wrap justify-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium">
          <Link href="/movies" className="hover:text-foreground transition-colors">Filmes</Link>
          <Link href="/series" className="hover:text-foreground transition-colors">Séries</Link>
          <Link href="/importar" className="hover:text-foreground transition-colors">Migração</Link>
          <FooterSignUpLink />
          <Link href="/termos" className="hover:text-foreground transition-colors">Termos</Link>
          <Link href="/privacidade" className="hover:text-foreground transition-colors">Privacidade</Link>
        </div>
        <div className="flex flex-col md:items-end items-center gap-3">
          <div className="flex items-center gap-1">
            <a
              href="https://instagram.com/nitrateapp"
              target="_blank"
              rel="noreferrer"
              aria-label="Nitrate no Instagram (@nitrateapp)"
              title="@nitrateapp no Instagram"
              className="p-1.5 rounded-full hover:text-foreground hover:bg-white/5 transition-colors"
            >
              <InstagramLogoIcon size={18} />
            </a>
            <a
              href="https://x.com/nitraterbr"
              target="_blank"
              rel="noreferrer"
              aria-label="Nitrate no X (@nitraterbr)"
              title="@nitraterbr no X"
              className="p-1.5 rounded-full hover:text-foreground hover:bg-white/5 transition-colors"
            >
              <XLogoIcon size={17} />
            </a>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-mono uppercase tracking-widest">
            Feito com <HeartIcon size={13} weight="fill" className="text-brand-orange" aria-label="amor" /> ao cinema · {new Date().getFullYear()}
          </div>
        </div>
      </div>
      {/* atribuição exigida pelos termos da API do TMDB */}
      <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3 text-xs text-center sm:text-left">
        <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="shrink-0 opacity-80 hover:opacity-100 transition-opacity">
          <Image src="/tmdb-logo.svg" alt="The Movie Database (TMDB)" width={110} height={14} />
        </a>
        <p>{TMDB_NOTICE}</p>
      </div>
    </footer>
  );
}
