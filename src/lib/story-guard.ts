// Proteções das rotas que geram as imagens dos Stories (/u/.../story): cada imagem custa CPU
// (renderizar 1080x1920 e buscar fontes e cenas), então a rota só gera para URLs canônicas e com
// um limite por IP. Fica na memória do processo: basta para o site, que roda num container só.

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30; // por IP a cada minuto; quem compartilha gera poucas imagens por vez

const hits = new Map<string, { count: number; resetAt: number }>();

/**
 * IP de quem pediu. O site fica atrás do proxy do host, que acrescenta o IP de quem se conectou
 * a ele no fim do X-Forwarded-For; o começo da lista pode ser inventado, então vale o último
 * (igual ao ClientIp do backend).
 */
function clientIp(request: Request): string {
  const last = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return last || request.headers.get("x-real-ip")?.trim() || "desconhecido";
}

/** 429 quando o IP passou do limite; null para seguir */
export function storyRateLimit(request: Request): Response | null {
  const now = Date.now();
  // limpeza das janelas vencidas, para o mapa não crescer sem fim
  if (hits.size > 10_000) {
    for (const [ip, entry] of hits) if (entry.resetAt <= now) hits.delete(ip);
  }

  const ip = clientIp(request);
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return null;
  }
  entry.count++;
  if (entry.count <= MAX_PER_WINDOW) return null;
  return new Response("Muitas imagens em pouco tempo. Espere um pouco e tente de novo.", {
    status: 429,
    headers: { "Retry-After": String(Math.ceil((entry.resetAt - now) / 1000)) },
  });
}

/**
 * 308 para a URL canônica quando a consulta da URL pedida é outra (parâmetro desconhecido, valor
 * inválido, repetido ou fora de ordem): assim cada imagem tem um endereço só, e variações da URL
 * não geram a mesma imagem de novo. null quando a URL já é a canônica.
 */
export function canonicalRedirect(request: Request, canonical: URLSearchParams): Response | null {
  const url = new URL(request.url);
  const query = canonical.toString();
  if (url.search === (query ? `?${query}` : "")) return null;
  // Location relativo: atrás do proxy, o host de request.url pode ser o interno do container
  return new Response(null, {
    status: 308,
    headers: { Location: `${url.pathname}${query ? `?${query}` : ""}` },
  });
}

// caminho de imagem do TMDB, como "/abc123XYZ.jpg"
const TMDB_IMAGE_PATH = /^\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/;

/**
 * Consulta canônica das imagens de reviews e de séries, na ordem em que o site monta a URL:
 * ?estilo=cena (o estilo padrão vai sem parâmetro) e ?fundo=/caminho-da-cena.jpg.
 */
export function canonicalStoryQuery(search: URLSearchParams): URLSearchParams {
  const canonical = new URLSearchParams();
  if (search.get("estilo") === "cena") canonical.set("estilo", "cena");
  const fundo = search.get("fundo");
  if (fundo && TMDB_IMAGE_PATH.test(fundo)) canonical.set("fundo", fundo);
  return canonical;
}

/**
 * Cache das imagens de reviews e séries (públicas): o navegador guarda por pouco tempo, para a
 * nota editada aparecer logo; um cache compartilhado (CDN/proxy) guarda por uma hora.
 */
export const PUBLIC_STORY_CACHE = "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400";
