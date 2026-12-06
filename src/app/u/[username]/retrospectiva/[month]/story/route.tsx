import type { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { apiFetch } from "@/lib/api-client";
import { loadGoogleFont } from "@/lib/og-fonts";
import type { AnnualRetrospective, Retrospective, RetrospectiveSeries } from "@/lib/types/retrospective";
import { availableCards, isAnnualCard, YEAR_PATTERN } from "@/lib/annual-retrospective";
import { monthLabel } from "@/utils/format";
import { posterUrl } from "@/utils/poster";
import { canonicalRedirect, storyRateLimit } from "@/lib/story-guard";
import { sameUsername } from "@/utils/username";
import { AnnualStory } from "./annual-cards";
import { CHARCOAL, FilmStrip, HEIGHT, MUTED, ORANGE, PAPER, Ranking, SAFE_BOTTOM, Star, StoryFooter, StoryHeader, WIDTH } from "./story-parts";

/**
 * Imagem da retrospectiva no formato dos Stories (1080x1920), para compartilhar no Instagram.
 * GET /u/{username}/retrospectiva/{mes}/story — exige a sessão do dono: o cookie nitrate_session
 * (Domain=nitrate.com.br, então chega também aqui) vai para o backend como Authorization, porque a
 * retrospectiva é privada. A mensal não aceita parâmetros de consulta (308 para a URL sem eles).
 *
 * GET /u/{username}/retrospectiva/{ano}/story?card=favoritos — uma das imagens da retrospectiva
 * anual (resumo, favoritos, destaques, series ou meses); o resumo, que é o padrão, vai sem parâmetro.
 */

const SESSION_COOKIE = "nitrate_session";
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string; month: string }> },
) {
  const { username, month: period } = await params;
  const annual = YEAR_PATTERN.test(period);
  if (!annual && !MONTH_PATTERN.test(period)) {
    return new Response("Retrospectiva não encontrada", { status: 404 });
  }

  // anual: ?card= só com um card válido, e sem ele no resumo
  const card = request.nextUrl.searchParams.get("card");
  const canonical = new URLSearchParams();
  if (annual && isAnnualCard(card) && card !== "resumo") canonical.set("card", card);
  const redirect = canonicalRedirect(request, canonical);
  if (redirect) return redirect;

  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (!session) {
    return new Response("Faça login para gerar a imagem", { status: 401 });
  }
  const limited = storyRateLimit(request);
  if (limited) return limited;

  const path = annual
    ? `/users/me/retrospective/year?year=${encodeURIComponent(period)}`
    : `/users/me/retrospective?month=${encodeURIComponent(period)}`;
  let retro: Retrospective | AnnualRetrospective;
  try {
    retro = await apiFetch<Retrospective | AnnualRetrospective>(path, {
      headers: { Authorization: `Bearer ${session}` },
    });
  } catch {
    return new Response("Retrospectiva não encontrada", { status: 404 });
  }
  // a sessão é de outra pessoa: não gera a imagem da retrospectiva de ninguém além do dono
  if (!sameUsername(retro.username, username)) {
    return new Response("Retrospectiva não encontrada", { status: 404 });
  }

  let image: React.ReactElement;
  if (annual) {
    const annualRetro = retro as AnnualRetrospective;
    const chosen = isAnnualCard(card) ? card : "resumo";
    // card sem o que mostrar (ex.: favoritos de quem não deu nenhuma nota)
    if (!availableCards(annualRetro).includes(chosen)) {
      return new Response("Retrospectiva não encontrada", { status: 404 });
    }
    image = <AnnualStory retro={annualRetro} card={chosen} />;
  } else {
    image = <Story retro={retro as Retrospective} />;
  }

  const font = await loadGoogleFont("Geist:wght@600");

  return new ImageResponse(image, {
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

      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: `48px 80px ${SAFE_BOTTOM}px` }}>
        <StoryHeader period={`${monthName} ${year}`} />

        {/* título */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 32, fontSize: 84, fontWeight: 600, lineHeight: 1, letterSpacing: -3 }}>
          <span>Minha retrospectiva</span>
          <span style={{ color: "rgba(249,249,248,0.55)" }}>{`de ${monthName}`}</span>
        </div>

        {/* número principal */}
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: 44 }}>
          <span style={{ fontSize: 190, fontWeight: 600, color: ORANGE, lineHeight: 0.85, letterSpacing: -7 }}>
            {String(retro.filmsCount)}
          </span>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 28, marginBottom: 10, fontSize: 36, color: "rgba(249,249,248,0.7)", lineHeight: 1.2 }}>
            <span>{retro.filmsCount === 1 ? "filme" : "filmes"}</span>
            <span>{retro.filmsCount === 1 ? "assistido" : "assistidos"}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: "auto", alignItems: "flex-end", marginBottom: 10 }}>
            {retro.averageRating !== null && (
              <div style={{ display: "flex", alignItems: "center", fontSize: 56, fontWeight: 600 }}>
                <Star size={44} />
                <span style={{ marginLeft: 12 }}>{retro.averageRating.toLocaleString("pt-BR")}</span>
              </div>
            )}
            <span style={{ fontSize: 28, color: MUTED, marginTop: 6 }}>
              {`${retro.likesCount} curtido${retro.likesCount === 1 ? "" : "s"}`}
            </span>
            {retro.seriesCount > 0 && (
              <span style={{ fontSize: 28, color: MUTED, marginTop: 6 }}>
                {`+ ${retro.seriesCount} série${retro.seriesCount === 1 ? "" : "s"}`}
              </span>
            )}
          </div>
        </div>

        {/* rankings */}
        <div style={{ display: "flex", marginTop: 48, gap: 56 }}>
          <Ranking
            title="Diretores em destaque"
            items={retro.topDirectors.slice(0, 4).map((d) => ({ label: d.name }))}
          />
          <Ranking
            title="Favoritos do mês"
            items={retro.favorites.slice(0, 4).map((f) => ({ label: f.movie.title, rating: f.rating }))}
          />
        </div>

        {/* gênero e série do mês, lado a lado */}
        {(retro.topGenres[0] || topSeries) && (
          <div style={{ display: "flex", marginTop: "auto", paddingTop: 32, gap: 56 }}>
            {retro.topGenres[0] && (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: 30, color: MUTED }}>Gênero do mês</span>
                <span style={{ fontSize: topSeries ? 56 : 72, fontWeight: 600, color: ORANGE, letterSpacing: -2 }}>
                  {retro.topGenres[0].name}
                </span>
              </div>
            )}
            {topSeries && (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: 30, color: MUTED }}>Série do mês</span>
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

        <StoryFooter label="nitrate · retrospectiva mensal" username={retro.username} />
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
