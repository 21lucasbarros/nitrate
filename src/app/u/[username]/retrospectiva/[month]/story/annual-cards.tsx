import type { AnnualRetrospective, RetrospectiveFilm, TopSeries } from "@/lib/types/retrospective";
import { type AnnualCard, busiestMonth, countsLabel, seriesEntriesLabel } from "@/lib/annual-retrospective";
import { monthLabel, shortMonthName } from "@/utils/format";
import { posterUrl } from "@/utils/poster";
import {
  CHARCOAL,
  FilmStrip,
  HEIGHT,
  Heart,
  MUTED,
  ORANGE,
  PAPER,
  RatingValue,
  SAFE_BOTTOM,
  SAFE_TOP,
  Star,
  StoryFooter,
  StoryHeader,
  WIDTH,
} from "./story-parts";

// Imagens da retrospectiva anual (1080x1920): uma por card, todas no mesmo visual da mensal

export function AnnualStory({ retro, card }: { retro: AnnualRetrospective; card: AnnualCard }) {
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
      {card === "resumo" && <Summary retro={retro} />}
      {card === "favoritos" && <Favorites retro={retro} />}
      {card === "destaques" && <Highlights retro={retro} />}
      {card === "series" && <SeriesCard retro={retro} />}
      {card === "meses" && <Months retro={retro} />}
    </div>
  );
}

/** `top`: espaço acima do cabeçalho; sem a tira de filme, é a área de segurança do topo */
function Body({ children, retro, top = SAFE_TOP }: { children: React.ReactNode; retro: AnnualRetrospective; top?: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: `${top}px 80px ${SAFE_BOTTOM}px` }}>
      <StoryHeader period={String(retro.year)} />
      {/* o conteúdo ocupa a sobra: o rodapé fica sempre embaixo, mesmo com pouca coisa no card */}
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{children}</div>
      <StoryFooter label={`nitrate · retrospectiva ${retro.year}`} username={retro.username} />
    </div>
  );
}

function Title({ first, second }: { first: string; second: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", marginTop: 40, fontSize: 80, fontWeight: 600, lineHeight: 1, letterSpacing: -3 }}>
      <span>{first}</span>
      <span style={{ color: "rgba(249,249,248,0.55)" }}>{second}</span>
    </div>
  );
}

function Label({ children }: { children: string }) {
  return <span style={{ fontSize: 30, color: MUTED }}>{children}</span>;
}

/** título de filme ou série que quebra em até `lines` linhas e só então ganha reticências */
function ClampedTitle({ text, fontSize, lines = 2 }: { text: string; fontSize: number; lines?: number }) {
  return (
    <span style={{ display: "block", fontSize, fontWeight: 600, lineHeight: 1.1, letterSpacing: -1, lineClamp: lines }}>
      {text}
    </span>
  );
}

function PosterImage({ path, width, height }: { path: string | null; width: number; height: number }) {
  const src = posterUrl(path, width > 300 ? "w500" : "w342");
  if (!src) return <div style={{ display: "flex", width, height, borderRadius: 8, backgroundColor: "#2A2F37", flexShrink: 0 }} />;
  // eslint-disable-next-line @next/next/no-img-element -- o next/og não usa next/image
  return <img src={src} width={width} height={height} style={{ width, height, objectFit: "cover", borderRadius: 8, flexShrink: 0 }} alt="" />;
}

/** nota e curtida de um registro, lado a lado */
function Marks({ rating, liked, size }: { rating: number | null; liked: boolean; size: number }) {
  if (rating === null && !liked) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", marginTop: 12 }}>
      {rating !== null && (
        <div style={{ display: "flex", marginLeft: -12 }}>
          <RatingValue rating={rating} size={size} fontSize={size * 1.15} />
        </div>
      )}
      {liked && (
        <div style={{ display: "flex", marginLeft: rating !== null ? 16 : 0 }}>
          <Heart size={size} />
        </div>
      )}
    </div>
  );
}

/** pôsteres da tira: favoritos, depois o primeiro e o último filme, depois as séries */
function stripFrames(retro: AnnualRetrospective): string[] {
  return [
    ...retro.favorites.map((f) => f.movie.posterPath),
    retro.firstFilm?.movie.posterPath,
    retro.lastFilm?.movie.posterPath,
    ...retro.topSeries.map((s) => s.series.posterPath),
  ]
    .map((path) => posterUrl(path, "w342"))
    .filter((src): src is string => !!src)
    .filter((src, i, all) => all.indexOf(src) === i)
    .slice(0, 4);
}

/* ---------- resumo ---------- */

function Summary({ retro }: { retro: AnnualRetrospective }) {
  const stats: [string, number][] = [
    ["reviews escritas", retro.reviewsCount],
    [retro.likesCount === 1 ? "curtido" : "curtidos", retro.likesCount],
    [retro.rewatchCount === 1 ? "reassistido" : "reassistidos", retro.rewatchCount],
  ];
  const genre = retro.topGenres[0];
  const person = retro.topDirectors[0]
    ? { label: "Diretor do ano", name: retro.topDirectors[0].name }
    : retro.topActors[0]
      ? { label: "Ator do ano", name: retro.topActors[0].name }
      : null;

  // div e não fragmento: o next/og não monta fragmentos como coluna
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <FilmStrip frames={stripFrames(retro)} />
      {/* a tira já ocupa a área de segurança do topo */}
      <Body retro={retro} top={64}>
        <Title first="Minha retrospectiva" second={`de ${retro.year}`} />

        {/* número principal */}
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: 56 }}>
          <span style={{ fontSize: 220, fontWeight: 600, color: ORANGE, lineHeight: 0.85, letterSpacing: -8 }}>
            {String(retro.filmsCount)}
          </span>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 28, marginBottom: 14, fontSize: 36, color: "rgba(249,249,248,0.7)", lineHeight: 1.2 }}>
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
              {`${retro.daysWatched} ${retro.daysWatched === 1 ? "dia" : "dias"} de sessão`}
            </span>
            {retro.seriesCount > 0 && (
              <span style={{ fontSize: 28, color: MUTED, marginTop: 6 }}>
                {`+ ${retro.seriesCount} ${retro.seriesCount === 1 ? "série" : "séries"}`}
              </span>
            )}
          </div>
        </div>

        {/* números menores */}
        <div style={{ display: "flex", marginTop: 64, gap: 24 }}>
          {stats.map(([label, value]) => (
            <div
              key={label}
              style={{ display: "flex", flexDirection: "column", flex: 1, padding: "28px 32px", borderRadius: 16, backgroundColor: "rgba(249,249,248,0.06)" }}
            >
              <span style={{ fontSize: 72, fontWeight: 600, letterSpacing: -2, lineHeight: 1 }}>{String(value)}</span>
              <span style={{ fontSize: 28, color: MUTED, marginTop: 10 }}>{label}</span>
            </div>
          ))}
        </div>

        {/* gênero e diretor do ano */}
        {(genre || person) && (
          <div style={{ display: "flex", marginTop: "auto", gap: 56 }}>
            {genre && (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                <Label>Gênero do ano</Label>
                <span style={{ fontSize: 60, fontWeight: 600, color: ORANGE, letterSpacing: -2 }}>{genre.name}</span>
              </div>
            )}
            {person && (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                <Label>{person.label}</Label>
                <span
                  style={{
                    display: "block",
                    fontSize: person.name.length > 18 ? 44 : 60,
                    fontWeight: 600,
                    color: ORANGE,
                    letterSpacing: -1.5,
                    lineHeight: 1.1,
                    lineClamp: 2,
                  }}
                >
                  {person.name}
                </span>
              </div>
            )}
          </div>
        )}
      </Body>
    </div>
  );
}

/* ---------- favoritos ---------- */

function Favorites({ retro }: { retro: AnnualRetrospective }) {
  const [first, ...rest] = retro.favorites;
  // até 9 depois do primeiro, em duas colunas: a da esquerda com 5, a da direita com o resto
  const columns = [rest.slice(0, 5), rest.slice(5, 9)].filter((c) => c.length > 0);

  return (
    <Body retro={retro}>
      <Title first={retro.favorites.length === 1 ? "Meu favorito" : "Meus favoritos"} second={`de ${retro.year}`} />

      {first && (
        <div style={{ display: "flex", marginTop: 40, gap: 44 }}>
          <PosterImage path={first.movie.posterPath} width={240} height={360} />
          <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, justifyContent: "center" }}>
            <span style={{ fontSize: 100, fontWeight: 600, color: ORANGE, lineHeight: 0.9, letterSpacing: -4 }}>1</span>
            <div style={{ display: "flex", marginTop: 16 }}>
              <ClampedTitle text={first.movie.title} fontSize={first.movie.title.length > 24 ? 48 : 60} lines={3} />
            </div>
            {first.movie.director && (
              <span style={{ fontSize: 28, color: MUTED, marginTop: 12 }}>{first.movie.director}</span>
            )}
            <Marks rating={first.rating} liked={first.liked} size={34} />
          </div>
        </div>
      )}

      {columns.length > 0 && (
        <div style={{ display: "flex", marginTop: 40, gap: 40 }}>
          {columns.map((column, c) => (
            <div key={c} style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, gap: 16 }}>
              {column.map((film, i) => (
                <FavoriteRow key={film.movie.id} film={film} rank={c * 5 + i + 2} />
              ))}
            </div>
          ))}
        </div>
      )}
    </Body>
  );
}

function FavoriteRow({ film, rank }: { film: RetrospectiveFilm; rank: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <span style={{ width: 52, fontSize: 40, fontWeight: 600, color: ORANGE, letterSpacing: -1 }}>{String(rank)}</span>
      <PosterImage path={film.movie.posterPath} width={72} height={108} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
        <ClampedTitle text={film.movie.title} fontSize={28} />
        {film.rating !== null && (
          <div style={{ display: "flex", marginLeft: -12, marginTop: 6 }}>
            <RatingValue rating={film.rating} size={22} fontSize={24} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- destaques ---------- */

function Highlights({ retro }: { retro: AnnualRetrospective }) {
  const film = retro.favorites[0];
  const series = retro.topSeries[0];
  // sem filme ou sem série, o que sobra ganha o pôster maior
  const both = !!film && !!series;
  const people = [
    retro.topDirectors[0] && { label: "Diretor do ano", name: retro.topDirectors[0].name },
    retro.topActors[0] && { label: "Ator do ano", name: retro.topActors[0].name },
    retro.topGenres[0] && { label: "Gênero do ano", name: retro.topGenres[0].name },
  ].filter((p): p is { label: string; name: string } => !!p);

  return (
    <Body retro={retro}>
      <Title first="O melhor" second={`do meu ${retro.year}`} />

      {film && (
        <Highlight
          label="Filme do ano"
          posterPath={film.movie.posterPath}
          title={film.movie.title}
          subtitle={film.movie.director}
          rating={film.rating}
          liked={film.liked}
          large={!both}
        />
      )}
      {series && <SeriesHighlight entry={series} large={!both} />}

      {people.length > 0 && (
        <div style={{ display: "flex", marginTop: "auto", gap: 40 }}>
          {people.map((p) => (
            <div key={p.label} style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: 26, color: MUTED }}>{p.label}</span>
              <span
                style={{
                  display: "block",
                  fontSize: p.name.length > 16 ? 34 : 42,
                  fontWeight: 600,
                  color: ORANGE,
                  letterSpacing: -1,
                  lineHeight: 1.1,
                  marginTop: 4,
                  lineClamp: 2,
                }}
              >
                {p.name}
              </span>
            </div>
          ))}
        </div>
      )}
    </Body>
  );
}

function SeriesHighlight({ entry, large }: { entry: TopSeries; large: boolean }) {
  return (
    <Highlight
      label="Série do ano"
      posterPath={entry.series.posterPath}
      title={entry.series.name}
      subtitle={`${entry.entries} ${entry.entries === 1 ? "registro" : "registros"} no ano`}
      rating={entry.rating}
      liked={entry.liked}
      large={large}
    />
  );
}

function Highlight({ label, posterPath, title, subtitle, rating, liked, large }: {
  label: string;
  posterPath: string | null;
  title: string;
  subtitle: string | null;
  rating: number | null;
  liked: boolean;
  large: boolean;
}) {
  const width = large ? 360 : 260;
  return (
    <div style={{ display: "flex", marginTop: 48, gap: 44 }}>
      <PosterImage path={posterPath} width={width} height={width * 1.5} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, justifyContent: "center" }}>
        <Label>{label}</Label>
        <div style={{ display: "flex", marginTop: 12 }}>
          <ClampedTitle text={title} fontSize={title.length > 24 ? 48 : 64} lines={3} />
        </div>
        {subtitle && <span style={{ fontSize: 28, color: MUTED, marginTop: 12 }}>{subtitle}</span>}
        <Marks rating={rating} liked={liked} size={34} />
      </div>
    </div>
  );
}

/* ---------- séries ---------- */

function SeriesCard({ retro }: { retro: AnnualRetrospective }) {
  const stats = retro.seriesStats;
  if (!stats) return null; // availableCards só oferece o card com os números das séries
  const binge = stats.bingeDay;
  const genre = stats.topGenres[0];

  return (
    <Body retro={retro}>
      <Title first={retro.seriesCount === 1 ? "Minha série" : "Minhas séries"} second={`de ${retro.year}`} />

      <div style={{ display: "flex", alignItems: "flex-end", marginTop: 48 }}>
        <span style={{ fontSize: 200, fontWeight: 600, color: ORANGE, lineHeight: 0.85, letterSpacing: -7 }}>
          {String(retro.seriesCount)}
        </span>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 28, marginBottom: 10, fontSize: 36, color: "rgba(249,249,248,0.7)", lineHeight: 1.2 }}>
          <span>{retro.seriesCount === 1 ? "série" : "séries"}</span>
          <span>{retro.seriesCount === 1 ? "acompanhada" : "acompanhadas"}</span>
        </div>
        {stats.averageRating !== null && (
          <div style={{ display: "flex", alignItems: "center", marginLeft: "auto", marginBottom: 14, fontSize: 56, fontWeight: 600 }}>
            <Star size={44} />
            <span style={{ marginLeft: 12 }}>{stats.averageRating.toLocaleString("pt-BR")}</span>
          </div>
        )}
      </div>
      <span style={{ fontSize: 32, color: MUTED, marginTop: 20 }}>{seriesEntriesLabel(stats)}</span>

      {/* as séries do ano, na ordem da série do ano */}
      <div style={{ display: "flex", flexDirection: "column", marginTop: 44, gap: 16 }}>
        {retro.topSeries.slice(0, 4).map((entry, i) => (
          <div key={entry.series.id} style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <span style={{ width: 44, fontSize: 40, fontWeight: 600, color: ORANGE }}>{String(i + 1)}</span>
            <PosterImage path={entry.series.posterPath} width={80} height={120} />
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
              <ClampedTitle text={entry.series.name} fontSize={34} />
              <div style={{ display: "flex", alignItems: "center", marginTop: 6, fontSize: 26, color: MUTED }}>
                <span>{`${entry.entries} ${entry.entries === 1 ? "registro" : "registros"}`}</span>
                {entry.rating !== null && <RatingValue rating={entry.rating} size={22} fontSize={26} />}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* dia de maratona e gênero das séries */}
      {(binge || genre) && (
        <div style={{ display: "flex", marginTop: "auto", paddingTop: 32, gap: 48 }}>
          {binge && (
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
              <Label>{`Dia de maratona · ${binge.date.slice(8, 10)}/${binge.date.slice(5, 7)}`}</Label>
              <span style={{ fontSize: 48, fontWeight: 600, color: ORANGE, letterSpacing: -1.5 }}>
                {`${binge.entries} registros`}
              </span>
              <span style={{ display: "block", fontSize: 26, color: "rgba(249,249,248,0.75)", lineClamp: 2 }}>
                {`${binge.seriesEntries} de ${binge.series.name}`}
              </span>
            </div>
          )}
          {genre && (
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
              <Label>Gênero das séries</Label>
              <span style={{ display: "block", fontSize: genre.name.length > 14 ? 40 : 48, fontWeight: 600, color: ORANGE, letterSpacing: -1.5, lineHeight: 1.1, lineClamp: 2 }}>
                {genre.name}
              </span>
            </div>
          )}
        </div>
      )}
    </Body>
  );
}

/* ---------- mês a mês ---------- */

const CHART_HEIGHT = 420;

function Months({ retro }: { retro: AnnualRetrospective }) {
  const busiest = busiestMonth(retro.months);
  const max = Math.max(1, ...retro.months.map((m) => m.films + m.series));
  const hasSeries = retro.seriesEntriesCount > 0;

  return (
    <Body retro={retro}>
      <Title first={`Meu ${retro.year}`} second="mês a mês" />

      {busiest && (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 48 }}>
          <Label>Mês mais cinéfilo</Label>
          <span style={{ fontSize: 96, fontWeight: 600, color: ORANGE, letterSpacing: -3, lineHeight: 1.05, textTransform: "capitalize" }}>
            {monthLabel(busiest.month).split(" de ")[0]}
          </span>
          <span style={{ fontSize: 32, color: "rgba(249,249,248,0.75)" }}>{countsLabel(busiest.films, busiest.series)}</span>
        </div>
      )}

      {/* barras: filmes em laranja, séries por cima em claro */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: CHART_HEIGHT, marginTop: 40 }}>
        {retro.months.map((m) => {
          const total = m.films + m.series;
          return (
            <div key={m.month} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", flex: 1, height: "100%" }}>
              {total > 0 && (
                <span style={{ fontSize: 24, color: m === busiest ? ORANGE : MUTED, marginBottom: 8 }}>{String(total)}</span>
              )}
              {m.series > 0 && (
                <div style={{ display: "flex", width: "100%", height: (m.series / max) * (CHART_HEIGHT - 50), backgroundColor: "rgba(249,249,248,0.35)", borderRadius: m.films > 0 ? "6px 6px 0 0" : 6 }} />
              )}
              {m.films > 0 && (
                <div style={{ display: "flex", width: "100%", height: (m.films / max) * (CHART_HEIGHT - 50), backgroundColor: ORANGE, borderRadius: m.series > 0 ? "0 0 6px 6px" : 6 }} />
              )}
              {total === 0 && <div style={{ display: "flex", width: "100%", height: 6, borderRadius: 3, backgroundColor: "rgba(249,249,248,0.1)" }} />}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 14, marginTop: 14 }}>
        {retro.months.map((m) => (
          <span key={m.month} style={{ display: "flex", flex: 1, justifyContent: "center", fontSize: 22, color: MUTED }}>
            {shortMonthName(m.month)}
          </span>
        ))}
      </div>
      {hasSeries && (
        <div style={{ display: "flex", gap: 32, marginTop: 24, fontSize: 24, color: MUTED }}>
          <Legend color={ORANGE} label="filmes" />
          <Legend color="rgba(249,249,248,0.35)" label="registros de série" />
        </div>
      )}

      {/* primeiro e último filme do ano */}
      {retro.firstFilm && retro.lastFilm && (
        <div style={{ display: "flex", marginTop: "auto", gap: 40 }}>
          <Bookend label="Primeiro filme" film={retro.firstFilm} />
          {retro.lastFilm !== retro.firstFilm && retro.filmsCount > 1 && <Bookend label="Último filme" film={retro.lastFilm} />}
        </div>
      )}
    </Body>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ display: "flex", width: 20, height: 20, borderRadius: 4, backgroundColor: color }} />
      <span>{label}</span>
    </div>
  );
}

function Bookend({ label, film }: { label: string; film: RetrospectiveFilm }) {
  const [, month, day] = film.watchedOn.split("-");
  return (
    <div style={{ display: "flex", flex: 1, minWidth: 0, gap: 22, alignItems: "center" }}>
      <PosterImage path={film.movie.posterPath} width={110} height={165} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: 24, color: MUTED }}>{`${label} · ${day}/${month}`}</span>
        <div style={{ display: "flex", marginTop: 6 }}>
          <ClampedTitle text={film.movie.title} fontSize={32} />
        </div>
      </div>
    </div>
  );
}
