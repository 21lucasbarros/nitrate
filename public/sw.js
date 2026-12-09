// service worker do Nitrate: só cobre a falta de internet. Páginas e dados continuam vindo sempre da
// rede (são da conta de cada um e mudam o tempo todo), então nada é guardado além da tela offline.
// Ao mudar a tela, troque a versão do cache para os aparelhos pegarem a nova.
const CACHE = "nitrate-offline-v1";
const OFFLINE_URL = "/__offline";

// a tela vem pronta daqui, com estilo e ícone embutidos: sem rede, os CSS e JS do Next não carregam
const OFFLINE_HTML = `<!doctype html>
<html lang="pt-br">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#141517">
<title>Sem conexão · Nitrate</title>
<style>
  html, body { height: 100%; margin: 0; }
  body {
    display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box;
    background: #141517; color: #ECEDEE; text-align: center;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  }
  main { max-width: 340px; }
  svg { width: 64px; height: 64px; }
  h1 { font-size: 20px; margin: 20px 0 8px; }
  p { font-size: 15px; line-height: 1.5; color: #9A9EA5; margin: 0 0 24px; }
  a {
    display: inline-block; padding: 12px 24px; border-radius: 999px; text-decoration: none;
    background: #FF6A1C; color: #141517; font-weight: 600; font-size: 15px;
  }
</style>
</head>
<body>
<main>
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#1D1F22"/>
    <path fill="#ECEDEE" d="M13 15h11l17 22V15h10v34H40L23 27v22H13z"/>
    <g fill="#1D1F22">
      <rect x="16.5" y="35" width="4" height="4" rx="1"/>
      <rect x="16.5" y="42" width="4" height="4" rx="1"/>
      <rect x="44" y="18" width="4" height="4" rx="1"/>
      <rect x="44" y="25" width="4" height="4" rx="1"/>
    </g>
    <circle cx="53" cy="11" r="6" fill="#FF6A1C" stroke="#1D1F22" stroke-width="2.5"/>
  </svg>
  <h1>Sem conexão</h1>
  <p>Parece que você está sem internet. Assim que a conexão voltar, a página carrega de novo.</p>
  <a href="">Tentar de novo</a>
</main>
<script>addEventListener("online", () => location.reload());</script>
</body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.put(OFFLINE_URL, new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } })),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// só as navegações (abrir ou recarregar uma página): o resto (API, imagens, chunks) passa direto
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  event.respondWith(
    fetch(request).catch(() => caches.match(OFFLINE_URL).then((response) => response ?? Response.error())),
  );
});
