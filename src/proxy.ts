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

// tela com a cena de Blade Runner 2049 (K na escadaria com neve); a imagem fica em
// public/maintenance, liberada no matcher lá embaixo
const HTML = `<!doctype html>
<html lang="pt-br">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#8a9f9b">
<meta name="robots" content="noindex">
<title>Em manutenção · Nitrate</title>
<style>
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    min-height: 100%; overflow: hidden; background: #8a9f9b; color: #0e1716;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  }
  /* a cena: as bordas da imagem têm a mesma cor do fundo, então a máscara a dissolve na página */
  .scene { position: fixed; top: 0; bottom: 0; right: 6vw; height: 100vh; aspect-ratio: 496 / 619;
    background: url("/maintenance/k-neve.jpg") center / cover no-repeat; filter: saturate(.9) contrast(1.04);
    -webkit-mask: radial-gradient(ellipse 70% 62% at 50% 52%, #000 55%, transparent 100%);
            mask: radial-gradient(ellipse 70% 62% at 50% 52%, #000 55%, transparent 100%);
    animation: drift 30s ease-in-out infinite alternate; }
  @keyframes drift { from { transform: scale(1); } to { transform: scale(1.05); } }
  /* névoa e granulado por cima de tudo */
  .fog { position: fixed; inset: 0; pointer-events: none;
    background: linear-gradient(90deg, rgba(138,159,155,.92) 0%, rgba(138,159,155,.55) 38%, transparent 60%); }
  .grain { position: fixed; inset: -50%; pointer-events: none; opacity: .09; z-index: 3;
    background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
    animation: grain .6s steps(3) infinite; }
  @keyframes grain { 0% { transform: translate(0,0); } 33% { transform: translate(-4%,3%); } 66% { transform: translate(3%,-4%); } }
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }

  main { position: relative; z-index: 4; display: flex; flex-direction: column; justify-content: center;
    min-height: 100vh; max-width: 520px; padding: 48px 0 48px 8vw; }
  .brand { display: flex; align-items: center; gap: 12px; margin-bottom: 46px; }
  .brand svg { width: 34px; height: 34px; }
  .brand .word { display: flex; align-items: center; gap: 4px; font-size: 20px; font-weight: 700; letter-spacing: -.05em; text-transform: uppercase; color: #0e1716; }
  .brand .word i { width: 6px; height: 6px; margin-top: 4px; border-radius: 50%; background: #FF6A1C; }
  .kicker { margin: 0 0 14px; font-size: 12px; font-weight: 600; letter-spacing: .45em; text-transform: uppercase; color: #2c3b39; }
  h1 { margin: 0; font-weight: 200; font-size: clamp(44px, 6vw, 76px); line-height: .98; letter-spacing: -.01em; }
  h1 b { font-weight: 700; }
  .lead { margin: 22px 0 0; font-size: 15px; line-height: 1.6; color: #22302e; }
  .lead strong { color: #0e1716; }
  .credit { margin-top: 40px; font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: #3d4f4c; }

  .social { margin-top: 30px; display: flex; flex-direction: column; gap: 12px; }
  .social .hint { margin: 0; font-size: 13px; line-height: 1.4; color: #22302e; }
  .social .links { display: flex; gap: 10px; flex-wrap: wrap; }
  .social a { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 999px; text-decoration: none;
    font-weight: 600; font-size: 14px; color: #eef3f2; background: rgba(14,23,22,.86); transition: background .2s; }
  .social a:hover { background: #FF6A1C; color: #0e1716; }
  .social svg { width: 16px; height: 16px; flex: none; }

  /* celular: a cena em cima, ocupando a tela, e o texto subindo por cima da neve */
  @media (max-width: 820px) {
    body { overflow-y: auto; overflow-x: hidden; }
    .scene { position: absolute; left: 0; right: 0; top: 0; height: auto; width: 100%; aspect-ratio: 496 / 619;
      -webkit-mask: linear-gradient(#000 60%, transparent); mask: linear-gradient(#000 60%, transparent); }
    .fog { display: none; }
    main { max-width: none; min-height: 0; padding: calc(100vw * 619 / 496 * .62) 24px 40px; }
    .brand { position: absolute; top: 22px; left: 24px; margin: 0; }
  }
  @media (prefers-reduced-motion: reduce) { .scene, .grain { animation: none; } }
</style>
</head>
<body>
<div class="scene" role="img" aria-label="Cena de Blade Runner 2049: K deitado na escadaria coberta de neve"></div>
<div class="fog"></div>
<canvas aria-hidden="true"></canvas>
<div class="grain"></div>
<main>
  <div class="brand" aria-label="Nitrate">
    <svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#141517"/><path fill="#ECEDEE" d="M13 15h11l17 22V15h10v34H40L23 27v22H13z"/><g fill="#141517"><rect x="16.5" y="35" width="4" height="4" rx="1"/><rect x="16.5" y="42" width="4" height="4" rx="1"/><rect x="44" y="18" width="4" height="4" rx="1"/><rect x="44" y="25" width="4" height="4" rx="1"/></g><circle cx="53" cy="11" r="6" fill="#FF6A1C" stroke="#141517" stroke-width="2.5"/></svg>
    <span class="word">Nitrate<i></i></span>
  </div>
  <p class="kicker">Em manutenção</p>
  <h1>Uma pausa<br><b>na neve.</b></h1>
  <p class="lead">Seus filmes, reviews e listas estão a salvo. O Nitrate só parou para respirar e melhorar, e <strong>volta em 1º de janeiro</strong>.</p>
  <div class="social">
    <p class="hint">Qualquer novidade sai nas nossas redes. Fique de olho!</p>
    <div class="links">
      <a href="https://instagram.com/nitrateapp" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>@nitrateapp</a>
      <a href="https://x.com/nitratebr" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z"/></svg>@nitratebr</a>
    </div>
  </div>
  <div class="credit">Blade Runner 2049 (2017)</div>
</main>
<script>
  // neve caindo, como na cena
  const c = document.querySelector("canvas"), ctx = c.getContext("2d");
  let flakes = [];
  function resize() {
    const r = devicePixelRatio || 1; c.width = innerWidth * r; c.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0);
    flakes = Array.from({ length: Math.round(innerWidth * innerHeight / 9000) }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: .6 + Math.random() * 2.2, s: .3 + Math.random() * 1.1, w: Math.random() * 6.28,
    }));
  }
  function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const f of flakes) {
      f.y += f.s; f.w += .01; f.x += Math.sin(f.w) * .35 - .15;
      if (f.y > innerHeight + 4) { f.y = -4; f.x = Math.random() * innerWidth; }
      ctx.globalAlpha = .35 + f.r / 4; ctx.fillStyle = "#f4f8f7"; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  resize(); addEventListener("resize", resize);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) frame();
</script>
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
  // tudo, menos o JS/CSS do Next, o service worker (bloqueá-lo deixaria o antigo preso nos aparelhos)
  // e a imagem da própria tela de manutenção
  matcher: ["/((?!_next/static|sw.js|maintenance/).*)"],
};
