import { cache } from "react";
import { notFound } from "next/navigation";
import { ApiError, apiFetch } from "./api-client";

// a API travada (ex.: a rede da VPS caindo por alguns minutos) prendia cada página até o undici
// desistir, minutos depois: passado o limite, a página sai sem os dados, como com a API fora do ar
const SERVER_TIMEOUT = 8000;

/**
 * GET no servidor com cache de uma hora e limite de tempo. O signal desliga a memoização do fetch do
 * Next (layout, generateMetadata e página pedindo o mesmo filme viram três buscas): o cache() do React
 * devolve a mesma busca dentro de um render.
 */
const serverFetch = cache((path: string) =>
  apiFetch<unknown>(path, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(SERVER_TIMEOUT) }),
);

/**
 * Busca para o metadata das páginas (título, descrição, Open Graph), feita no servidor.
 * Guarda a resposta por uma hora e devolve null em qualquer erro: sem os dados, a página
 * sai com o título genérico em vez de quebrar.
 */
export async function fetchForMetadata<T>(path: string): Promise<T | null> {
  try {
    return (await serverFetch(path)) as T;
  } catch {
    return null;
  }
}

/**
 * Como fetchForMetadata, para o que é público a qualquer visitante (filmes, séries, pessoas, franquias):
 * se a API responde 404, a página sai com o status 404, e não 200 com "não encontrado" (que o Google
 * conta como soft 404). Outros erros (ex.: a API fora do ar) devolvem null, sem tirar a página da busca.
 * Não serve para listas e perfis: o servidor não tem a sessão, e o privado também volta 404.
 */
export async function fetchPublicOrNotFound<T>(path: string): Promise<T | null> {
  try {
    return (await serverFetch(path)) as T;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    return null;
  }
}

/** Descrição para a busca e para a prévia do link: uma linha, cortada no limite que o Google mostra. */
export function describe(text: string | null | undefined, max = 160): string | undefined {
  const clean = text?.replace(/\s+/g, " ").trim();
  if (!clean) return undefined;
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : cut.length)}…`;
}
