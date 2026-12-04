import type { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { apiFetch } from "@/lib/api-client";
import { loadGoogleFont } from "@/lib/og-fonts";
import type { Retrospective, RetrospectiveSeries } from "@/lib/types/retrospective";
import { monthLabel } from "@/utils/format";
import { posterUrl } from "@/utils/poster";
import { canonicalRedirect, storyRateLimit } from "@/lib/story-guard";
import { sameUsername } from "@/utils/username";

/**
 * Imagem da retrospectiva no formato dos Stories (1080x1920), para compartilhar no Instagram.
 * GET /u/{username}/retrospectiva/{mes}/story — exige a sessão do dono: o cookie nitrate_session
 * (Domain=nitrate.com.br, então chega também aqui) vai para o backend como Authorization, porque a
 * retrospectiva é privada. A rota não aceita parâmetros de consulta (308 para a URL sem eles).
 */

const SESSION_COOKIE = "nitrate_session";
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const WIDTH = 1080;
const HEIGHT = 1920;

const CHARCOAL = "#1D2128";
const ORANGE = "#FF6A1C";
const PAPER = "#F9F9F8";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string; month: string }> },
) {
  const { username, month } = await params;
  if (!MONTH_PATTERN.test(month)) {
    return new Response("Retrospectiva não encontrada", { status: 404 });
  }
  const redirect = canonicalRedirect(request, new URLSearchParams());
  if (redirect) return redirect;
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (!session) {
    return new Response("Faça login para gerar a imagem", { status: 401 });
  }
  const limited = storyRateLimit(request);
  if (limited) return limited;

  let retro: Retrospective;
  try {
    retro = await apiFetch<Retrospective>(`/users/me/retrospective?month=${encodeURIComponent(month)}`, {
      headers: { Authorization: `Bearer ${session}` },
    });
  } catch {
    return new Response("Retrospectiva não encontrada", { status: 404 });
  }
  // a sessão é de outra pessoa: não gera a imagem da retrospectiva de ninguém além do dono
  if (!sameUsername(retro.username, username)) {
    return new Response("Retrospectiva não encontrada", { status: 404 });
  }

  const font = await loadGoogleFont("Geist:wght@600");

  return new ImageResponse(<Story retro={retro} />, {
    width: WIDTH,
    height: HEIGHT,
    fonts: font ? [{ name: "Geist", data: font, weight: 600, style: "normal" }] : undefined,
    headers: {
      // privada: nada de cache compartilhado (CDN); só o navegador de quem pediu
      "Cache-Control": "private, max-age=300",
    },
  });
}

function Story({ retro }: { retro: Retrospective }) {
  const [monthName, year] = monthLabel(retro.month).split(" de ");
  // fotogramas da tira: favoritos primeiro, completando com o resto do mês
  // sem filmes suficientes, as séries completam a tira
  const frames = [
    ...[...retro.favorites, ...retro.films.filter((f) => !retro.favorites.includes(f))].map((f) => f.movie.posterPath),
    ...retro.series.map((s) => s.series.posterPath),
  ]
    .map((path) => posterUrl(path, "w342"))
    .filter((src): src is string => !!src)
    .filter((src, i, all) => all.indexOf(src) === i) // a mesma série em duas temporadas aparece uma vez
    .slice(0, 4);
  const topSeries = seriesOfTheMonth(retro.series);

  return (
    <div
      style={{
        width: WIDTH,
        height: HEIGHT,
        display: "flex",
        flexDirection: "column",
        backgroundColor: CHARCOAL,
        color: PAPER,
        fontFamily: "Geist",
      }}
    >
      <FilmStrip frames={frames} />

      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "64px 80px 72px" }}>
        {/* cabeçalho */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 600, letterSpacing: -1 }}>
            NITRATE
            <div style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: ORANGE, marginLeft: 6, marginTop: 10 }} />
          </div>
          <div style={{ fontSize: 34, color: "rgba(249,249,248,0.6)" }}>{`${monthName} ${year}`}</div>
        </div>

        {/* título */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 72, fontSize: 92, fontWeight: 600, lineHeight: 1, letterSpacing: -3 }}>
          <span>Minha retrospectiva</span>
          <span style={{ color: "rgba(249,249,248,0.55)" }}>{`de ${monthName}`}</span>
        </div>

        {/* número principal */}
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: 72 }}>
          <span style={{ fontSize: 220, fontWeight: 600, color: ORANGE, lineHeight: 0.85, letterSpacing: -8 }}>
            {String(retro.filmsCount)}
          </span>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 28, marginBottom: 14, fontSize: 36, color: "rgba(249,249,248,0.7)", lineHeight: 1.2 }}>
            <span>{retro.filmsCount === 1 ? "filme" : "filmes"}</span>
            <span>assistidos</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: "auto", alignItems: "flex-end", marginBottom: 10 }}>
            {retro.averageRating !== null && (
              <div style={{ display: "flex", alignItems: "center", fontSize: 56, fontWeight: 600 }}>
                <Star size={44} />
                <span style={{ marginLeft: 12 }}>{retro.averageRating.toLocaleString("pt-BR")}</span>
              </div>
            )}
            <span style={{ fontSize: 28, color: "rgba(249,249,248,0.6)", marginTop: 6 }}>
              {`${retro.likesCount} curtido${retro.likesCount === 1 ? "" : "s"}`}
            </span>
            {retro.seriesCount > 0 && (
              <span style={{ fontSize: 28, color: "rgba(249,249,248,0.6)", marginTop: 6 }}>
                {`+ ${retro.seriesCount} série${retro.seriesCount === 1 ? "" : "s"}`}
              </span>
            )}
          </div>
        </div>

        {/* rankings */}
        <div style={{ display: "flex", marginTop: 88, gap: 56 }}>
          <Ranking
            title="Diretores em destaque"
            items={retro.topDirectors.slice(0, 5).map((d) => ({ label: d.name }))}
          />
          <Ranking
            title="Favoritos do mês"
            items={retro.favorites.slice(0, 5).map((f) => ({ label: f.movie.title, rating: f.rating }))}
          />
        </div>

        {/* gênero e série do mês, lado a lado */}
        {(retro.topGenres[0] || topSeries) && (
          <div style={{ display: "flex", marginTop: "auto", gap: 56 }}>
            {retro.topGenres[0] && (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: 30, color: "rgba(249,249,248,0.6)" }}>Gênero do mês</span>
                <span style={{ fontSize: topSeries ? 56 : 72, fontWeight: 600, color: ORANGE, letterSpacing: -2 }}>
                  {retro.topGenres[0].name}
                </span>
              </div>
            )}
            {topSeries && (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: 30, color: "rgba(249,249,248,0.6)" }}>Série do mês</span>
                {/* nome longo quebra em até duas linhas; só passando disso ganha reticências */}
                <span
                  style={{
                    display: "block",
                    fontSize: topSeries.series.name.length > 36 ? 38 : topSeries.series.name.length > 18 ? 44 : 56,
                    fontWeight: 600,
                    color: ORANGE,
                    letterSpacing: -1.5,
                    lineHeight: 1.1,
                    lineClamp: 2,
                  }}
                >
                  {topSeries.series.name}
                </span>
                {topSeries.rating !== null && (
                  <div style={{ display: "flex", alignItems: "center", marginTop: 6, fontSize: 28, color: "rgba(249,249,248,0.7)" }}>
                    <Star size={24} />
                    <span style={{ marginLeft: 6 }}>{topSeries.rating.toLocaleString("pt-BR")}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* rodapé */}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 48, fontSize: 28, color: "rgba(249,249,248,0.5)" }}>
          <span>nitrate · retrospectiva mensal</span>
          <span>{`@${retro.username}`}</span>
        </div>
      </div>
    </div>
  );
}

/** a série de maior nota no mês (curtida desempata); sem notas nem curtidas, a mais recente */
function seriesOfTheMonth(entries: RetrospectiveSeries[]): RetrospectiveSeries | null {
  if (entries.length === 0) return null;
  return [...entries].sort(
    (a, b) =>
      (b.rating ?? 0) - (a.rating ?? 0) ||
      Number(b.liked) - Number(a.liked) ||
      b.watchedOn.localeCompare(a.watchedOn),
  )[0];
}

/** tira de filme 35mm: perfurações em cima e embaixo, pôsteres como fotogramas */
function Perforations() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "0 30px" }}>
      {Array.from({ length: 14 }, (_, i) => (
        <div key={i} style={{ width: 36, height: 26, borderRadius: 6, backgroundColor: CHARCOAL }} />
      ))}
    </div>
  );
}

function FilmStrip({ frames }: { frames: string[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", backgroundColor: "#0B0D10", padding: "22px 0", gap: 22 }}>
      <Perforations />
      <div style={{ display: "flex", gap: 18, padding: "0 30px", height: 380 }}>
        {frames.length === 0 ? (
          <div style={{ display: "flex", flex: 1, backgroundColor: "#2A2F37", borderRadius: 6 }} />
        ) : (
          frames.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- o next/og não usa next/image
            <img
              key={i}
              src={src}
              width={240}
              height={360}
              style={{ width: 240, height: 380, objectFit: "cover", borderRadius: 6 }}
              alt=""
            />
          ))
        )}
      </div>
      <Perforations />
    </div>
  );
}

function Ranking({ title, items }: { title: string; items: { label: string; rating?: number | null }[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
      <span style={{ fontSize: 34, fontWeight: 600, marginBottom: 22 }}>{title}</span>
      {items.length === 0 ? (
        <span style={{ fontSize: 30, color: "rgba(249,249,248,0.5)" }}>—</span>
      ) : (
        items.map((item, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", fontSize: 32, marginBottom: 14 }}>
            <span style={{ width: 40, color: ORANGE, fontWeight: 600 }}>{String(i + 1)}</span>
            <span
              style={{
                flex: 1,
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
                color: "rgba(249,249,248,0.9)",
              }}
            >
              {item.label}
            </span>
            {item.rating != null && (
              <div style={{ display: "flex", alignItems: "center", marginLeft: 12, fontSize: 28, color: "rgba(249,249,248,0.7)" }}>
                <Star size={24} />
                <span style={{ marginLeft: 6 }}>{item.rating.toLocaleString("pt-BR")}</span>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

// estrela em SVG: o caractere ★ não existe na fonte usada pelo next/og
function Star({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path
        fill={ORANGE}
        d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"
      />
    </svg>
  );
}
