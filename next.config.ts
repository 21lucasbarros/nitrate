import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// origem da API (lida no build, como no lib/config.ts): é para onde vão os fetches e de onde vêm
// as fotos de perfil. Valor inválido não quebra o build, só fica fora da CSP.
function apiOrigin(): string | null {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").origin;
  } catch {
    return null;
  }
}
const api = apiOrigin() ?? "";
const tmdbImages = "https://image.tmdb.org https://media.themoviedb.org";

// CSP sem nonce (com nonce toda página viraria renderização dinâmica), então script-src precisa de
// 'unsafe-inline' para os scripts inline do Next, e ela sozinha não impede um XSS de rodar. O token
// da sessão fica no cookie HttpOnly, fora do alcance do JavaScript, então um XSS não consegue lê-lo
// nem levá-lo embora; connect-src e img-src ainda limitam para onde um script injetado manda dados
// (só o site e a API). Além disso: iframe de outro domínio (clickjacking), plugins, troca do <base>
// e formulário para fora.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`, // o dev do Next usa eval
  "style-src 'self' 'unsafe-inline'",
  // blob: é a prévia da foto no recorte do avatar e da imagem dos Stories
  `img-src 'self' data: blob: ${tmdbImages} ${api}`,
  `connect-src 'self' ${api}`,
  // blob: é a prévia do vídeo da retrospectiva, gerado no próprio aparelho
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
]
  .map((directive) => directive.trim())
  .join("; ");

// headers de segurança em todas as páginas
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // HTTPS obrigatório por 2 anos; no dev (http://localhost) não faz sentido
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
  { key: "X-Frame-Options", value: "DENY" }, // navegadores antigos, que não leem frame-ancestors
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  // a imagem Docker leva só o servidor mínimo que o next build gera em .next/standalone (ver o Dockerfile)
  output: "standalone",
  // sem o X-Powered-By: Next.js (não conta a quem procura falhas qual framework roda aqui)
  poweredByHeader: false,
  images: {
    // 75 nas miniaturas; 85 nas cenas de fundo, que ocupam a tela inteira
    qualities: [75, 85],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.themoviedb.org",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/**",
      },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // o service worker sempre conferido no servidor, para uma versão nova chegar logo aos aparelhos
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
    ];
  },
};

export default nextConfig;
