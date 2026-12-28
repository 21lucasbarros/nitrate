import { NextResponse, type NextRequest } from "next/server";

// MANUTENÇÃO: o Neon bateu o limite de gasto do mês, então o site fica fora do ar até a virada do
// ano (00:00 de 1º de janeiro, horário de Brasília). Depois dessa hora o proxy só deixa passar,
// sem precisar de deploy; para apagar de vez, remova este arquivo.
const MAINTENANCE_UNTIL = new Date("2027-01-01T00:00:00-03:00");

// o healthcheck do container (Dockerfile/Coolify) bate em http://127.0.0.1:3000/ e precisa de 200,
// senão o container é dado como doente e reiniciado
function isHealthcheck(request: NextRequest): boolean {
  const host = (request.headers.get("host") ?? "").split(":")[0];
  return host === "127.0.0.1" || host === "localhost";
}

const HTML = `<!doctype html>
<html lang="pt-br">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#141517">
<meta name="robots" content="noindex">
<title>Em manutenção · Nitrate</title>
<style>
  html, body { height: 100%; margin: 0; }
  body {
    display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box;
    background: #141517; color: #ECEDEE; text-align: center;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  }
  main { max-width: 380px; }
  svg { width: 64px; height: 64px; }
  h1 { font-size: 22px; margin: 20px 0 8px; }
  p { font-size: 15px; line-height: 1.5; color: #9A9EA5; margin: 0; }
  strong { color: #FF6A1C; font-weight: 600; }
</style>
</head>
<body>
<main>
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#1D1F22"/>
    <path fill="#ECEDEE" d="M13 15h11l17 22V15h10v34H40L23 27v22H13z"/>
  </svg>
  <h1>O Nitrate está em manutenção</h1>
  <p>Voltamos em <strong>1º de janeiro</strong>. Obrigado pela paciência e boas festas!</p>
</main>
</body>
</html>`;

export function proxy(request: NextRequest) {
  if (Date.now() >= MAINTENANCE_UNTIL.getTime() || isHealthcheck(request)) {
    return NextResponse.next();
  }
  const retryAfter = Math.max(60, Math.ceil((MAINTENANCE_UNTIL.getTime() - Date.now()) / 1000));
  return new NextResponse(HTML, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": String(retryAfter),
    },
  });
}

export const config = {
  // tudo, menos o JS/CSS do Next e o service worker (bloqueá-lo deixaria o antigo preso nos aparelhos)
  matcher: ["/((?!_next/static|sw.js).*)"],
};
