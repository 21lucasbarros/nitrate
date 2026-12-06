import type { AnnualRetrospective, RetrospectiveFilm, TopSeries } from "../types/retrospective";
import { busiestMonth, countsLabel, seriesEntriesLabel } from "../annual-retrospective";
import { monthLabel, shortMonthName } from "@/utils/format";

// Cenas do vídeo da retrospectiva anual, desenhadas num canvas 1080x1920. Cada cena é uma função
// do tempo: o mesmo instante sempre gera o mesmo quadro, então dá para desenhar a prévia e o vídeo
// com o mesmo código. Visual igual ao das imagens dos Stories (annual-cards.tsx).

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
// o vídeo dura a soma das cenas que a pessoa tem, mas nunca menos que isso (as cenas esticam);
// com todas, passa um pouco (35 s), bem dentro dos 60 s de um Story
const MIN_DURATION = 30; // segundos

const CHARCOAL = "#1D2128";
const STRIP = "#0B0D10";
const ORANGE = "#FF6A1C";
const PAPER = "#F9F9F8";
const MUTED = "rgba(249,249,248,0.6)";
const PLACEHOLDER = "#2A2F37";

// áreas de segurança dos Stories: texto só entre SAFE_TOP e SAFE_BOTTOM
const SAFE_TOP = 250;
const SAFE_BOTTOM = 1670;
const LEFT = 80;
const RIGHT = WIDTH - 80;

// mesmas formas dos SVGs das imagens, num quadro de 24x24
const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z";
const HEART = "M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z";

export interface VideoAssets {
  /** família da Geist no canvas (a do next/font, lida da variável CSS) */
  font: string;
  /** pôster por caminho do TMDB; null se não carregou */
  posters: Map<string, HTMLImageElement | null>;
}

type SceneId = "intro" | "numbers" | "favorites" | "highlights" | "series" | "months" | "outro";

// duração de cada cena; as que faltam saem, e se o total ficar abaixo de MIN_DURATION as outras esticam
const BASE_DURATION: Record<SceneId, number> = {
  intro: 3,
  numbers: 5,
  favorites: 7,
  highlights: 5,
  series: 5,
  months: 5,
  outro: 5,
};

const FADE = 0.35;

interface Scene {
  id: SceneId;
  start: number;
  duration: number;
}

export function timeline(retro: AnnualRetrospective): Scene[] {
  const ids: SceneId[] = ["intro", "numbers"];
  if (retro.favorites.length > 0) ids.push("favorites");
  if (retro.favorites.length > 0 || retro.topSeries.length > 0) ids.push("highlights");
  if (retro.seriesCount > 0 && retro.seriesStats) ids.push("series");
  ids.push("months", "outro");
  const base = ids.reduce((sum, id) => sum + BASE_DURATION[id], 0);
  const scale = Math.max(1, MIN_DURATION / base);
  let start = 0;
  return ids.map((id) => {
    const scene = { id, start, duration: BASE_DURATION[id] * scale };
    start += scene.duration;
    return scene;
  });
}

/** duração do vídeo em segundos: onde termina a última cena */
export function videoDuration(retro: AnnualRetrospective): number {
  const last = timeline(retro).at(-1);
  return last ? Math.round(last.start + last.duration) : MIN_DURATION;
}

/** os caminhos de pôster que o vídeo usa, para carregar antes de desenhar */
export function posterPaths(retro: AnnualRetrospective): string[] {
  return [
    ...retro.favorites.map((f) => f.movie.posterPath),
    ...retro.topSeries.map((s) => s.series.posterPath),
    retro.seriesStats?.mostWatched?.series.posterPath ?? null,
    retro.seriesStats?.bingeDay?.series.posterPath ?? null,
    retro.firstFilm?.movie.posterPath ?? null,
    retro.lastFilm?.movie.posterPath ?? null,
  ].filter((p, i, all): p is string => !!p && all.indexOf(p) === i);
}

export function drawFrame(ctx: CanvasRenderingContext2D, retro: AnnualRetrospective, assets: VideoAssets, scenes: Scene[], time: number) {
  ctx.save();
  ctx.fillStyle = CHARCOAL;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const index = scenes.findIndex((s) => time < s.start + s.duration);
  const scene = scenes[index === -1 ? scenes.length - 1 : index];
  const local = time - scene.start;
  const last = scene === scenes[scenes.length - 1];

  // entrada e saída de cada cena: some e sobe um pouco; a última fica até o fim
  const fadeIn = scene.start === 0 ? 1 : clamp01(local / FADE);
  const fadeOut = last ? 1 : clamp01((scene.duration - local) / FADE);
  const alpha = Math.min(fadeIn, fadeOut);
  ctx.globalAlpha = alpha;
  ctx.translate(0, (1 - easeOutCubic(fadeIn)) * 24 - (1 - fadeOut) * 24);

  const d = new Draw(ctx, assets);
  switch (scene.id) {
    case "intro": intro(d, retro, local); break;
    case "numbers": numbers(d, retro, local); break;
    case "favorites": favorites(d, retro, local); break;
    case "highlights": highlights(d, retro, local); break;
    case "series": series(d, retro, local); break;
    case "months": months(d, retro, local); break;
    case "outro": outro(d, retro, local); break;
  }
  ctx.restore();
}

/* ---------- tempo ---------- */

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function easeOutCubic(n: number) {
  return 1 - Math.pow(1 - n, 3);
}

/** progresso de 0 a 1 de uma animação que começa em `start` e dura `duration` (com easing) */
function at(time: number, start: number, duration: number) {
  return easeOutCubic(clamp01((time - start) / duration));
}

/* ---------- desenho ---------- */

interface TextOptions {
  size: number;
  color?: string;
  align?: CanvasTextAlign;
  alpha?: number;
  /** largura máxima; com `lines`, quebra em até tantas linhas e só então põe reticências */
  maxWidth?: number;
  lines?: number;
  lineHeight?: number;
}

class Draw {
  constructor(readonly ctx: CanvasRenderingContext2D, readonly assets: VideoAssets) {}

  font(size: number) {
    return `600 ${size}px ${this.assets.font}`;
  }

  /** escreve com a linha de base em `y`; devolve o y da última linha */
  text(value: string, x: number, y: number, o: TextOptions): number {
    const { ctx } = this;
    ctx.save();
    ctx.font = this.font(o.size);
    ctx.fillStyle = o.color ?? PAPER;
    ctx.textAlign = o.align ?? "left";
    ctx.textBaseline = "alphabetic";
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    const lines = o.maxWidth ? this.wrap(value, o.maxWidth, o.lines ?? 1) : [value];
    const lineHeight = o.lineHeight ?? o.size * 1.1;
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
    ctx.restore();
    return y + (lines.length - 1) * lineHeight;
  }

  /** quebra por palavras; o que não couber nas linhas vira reticências */
  wrap(value: string, maxWidth: number, maxLines: number): string[] {
    const { ctx } = this;
    const words = value.split(/\s+/);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth || !current) {
        current = next;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxWidth)) return lines;
    const kept = lines.slice(0, maxLines);
    let lastLine = kept[maxLines - 1] ?? "";
    while (lastLine && ctx.measureText(`${lastLine}…`).width > maxWidth) lastLine = lastLine.slice(0, -1).trimEnd();
    kept[kept.length - 1] = `${lastLine}…`;
    return kept;
  }

  roundRect(x: number, y: number, w: number, h: number, r: number) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** pôster recortado para preencher o retângulo (como object-fit: cover), com cantos arredondados */
  poster(path: string | null, x: number, y: number, w: number, h: number, r = 8) {
    const { ctx } = this;
    const img = path ? this.assets.posters.get(path) : null;
    ctx.save();
    this.roundRect(x, y, w, h, r);
    ctx.clip();
    if (img) {
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = w / scale;
      const sh = h / scale;
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
    } else {
      ctx.fillStyle = PLACEHOLDER;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  shape(path: string, x: number, y: number, size: number, color = ORANGE) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
    ctx.restore();
  }

  /** ★ 4,5 e ♥, com a linha de base em `y`; devolve a largura ocupada */
  marks(rating: number | null, liked: boolean, x: number, y: number, size: number) {
    let cursor = x;
    if (rating !== null) {
      this.shape(STAR, cursor, y - size * 0.92, size);
      cursor += size + size * 0.3;
      this.text(rating.toLocaleString("pt-BR"), cursor, y, { size: size * 1.05, color: "rgba(249,249,248,0.8)" });
      this.ctx.font = this.font(size * 1.05);
      cursor += this.ctx.measureText(rating.toLocaleString("pt-BR")).width + size * 0.6;
    }
    if (liked) {
      this.shape(HEART, cursor, y - size * 0.92, size);
      cursor += size;
    }
    return cursor - x;
  }

  /** título de duas linhas das cenas: a primeira clara, a segunda apagada */
  title(first: string, second: string, alpha = 1) {
    this.text(first, LEFT, SAFE_TOP + 120, { size: 84, alpha });
    this.text(second, LEFT, SAFE_TOP + 210, { size: 84, color: "rgba(249,249,248,0.55)", alpha });
  }

  /** desloca e apaga o que for desenhado dentro de `fn` conforme o progresso `p` */
  enter(p: number, dx: number, dy: number, fn: () => void) {
    if (p <= 0) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.translate((1 - p) * dx, (1 - p) * dy);
    fn();
    ctx.restore();
  }
}

/* ---------- cenas ---------- */

/** abertura: tira de filme correndo, NITRATE, "Minha retrospectiva" e o ano grande */
function intro(d: Draw, retro: AnnualRetrospective, t: number) {
  filmStrip(d, posterPaths(retro), 110, t);

  d.enter(at(t, 0.2, 0.6), 0, 20, () => {
    d.text("NITRATE", LEFT, 720, { size: 48 });
    d.ctx.font = d.font(48);
    const w = d.ctx.measureText("NITRATE").width;
    d.ctx.fillStyle = ORANGE;
    d.ctx.beginPath();
    d.ctx.arc(LEFT + w + 14, 712, 7, 0, Math.PI * 2);
    d.ctx.fill();
  });
  d.enter(at(t, 0.45, 0.7), 0, 40, () => d.text("Minha retrospectiva", LEFT, 850, { size: 76 }));
  d.enter(at(t, 0.75, 0.8), 0, 80, () => d.text(String(retro.year), LEFT - 10, 1170, { size: 330, color: ORANGE }));
  d.enter(at(t, 1.3, 0.6), 0, 20, () => d.text(`@${retro.username}`, LEFT, 1290, { size: 40, color: MUTED }));
}

/** tira de filme 35 mm com os pôsteres, correndo para a esquerda */
function filmStrip(d: Draw, paths: string[], y: number, t: number) {
  const { ctx } = d;
  const posterW = 230;
  const posterH = 330;
  const gap = 18;
  const height = posterH + 2 * 22 + 2 * 26 + 2 * 22;
  ctx.fillStyle = STRIP;
  ctx.fillRect(0, y, WIDTH, height);

  const offset = -((t * 160) % (posterW + gap));
  // perfurações acompanham o movimento dos fotogramas
  for (const py of [y + 22, y + height - 22 - 26]) {
    for (let x = offset % 76; x < WIDTH; x += 76) {
      d.roundRect(x + 20, py, 36, 26, 6);
      ctx.fillStyle = CHARCOAL;
      ctx.fill();
    }
  }
  const frames = paths.length > 0 ? paths : [null];
  const first = Math.floor((t * 160) / (posterW + gap));
  for (let i = 0; offset + i * (posterW + gap) < WIDTH; i++) {
    const path = frames[(first + i) % frames.length];
    d.poster(path, offset + i * (posterW + gap) + 20, y + 22 + 26 + 22, posterW, posterH, 6);
  }
}

/** o número de filmes contando, e depois nota, dias de sessão e séries */
function numbers(d: Draw, retro: AnnualRetrospective, t: number) {
  d.enter(at(t, 0.1, 0.5), 0, 20, () => d.text(`Em ${retro.year} você assistiu`, LEFT, SAFE_TOP + 170, { size: 46, color: MUTED }));

  const count = Math.round(at(t, 0.3, 2.2) * retro.filmsCount);
  d.text(String(count), LEFT - 12, SAFE_TOP + 520, { size: 360, color: ORANGE, alpha: at(t, 0.2, 0.3) });
  d.enter(at(t, 0.6, 0.6), 0, 20, () =>
    d.text(retro.filmsCount === 1 ? "filme" : "filmes", LEFT, SAFE_TOP + 640, { size: 72 }),
  );

  const stats: [string, string][] = [];
  if (retro.averageRating !== null) stats.push([`★ ${retro.averageRating.toLocaleString("pt-BR")}`, "de nota média"]);
  stats.push([String(retro.daysWatched), retro.daysWatched === 1 ? "dia de sessão" : "dias de sessão"]);
  // a terceira linha: as séries, ou as reviews para quem não registrou série (zero não vira destaque)
  if (retro.seriesCount > 0) stats.push([`+ ${retro.seriesCount}`, retro.seriesCount === 1 ? "série" : "séries"]);
  else if (retro.reviewsCount > 0) stats.push([String(retro.reviewsCount), retro.reviewsCount === 1 ? "review escrita" : "reviews escritas"]);

  stats.forEach(([value, label], i) => {
    const y = SAFE_TOP + 860 + i * 150;
    d.enter(at(t, 2.4 + i * 0.35, 0.6), -60, 0, () => {
      // a estrela do texto vira o desenho da estrela (a fonte pode não ter o caractere)
      let x = LEFT;
      let text = value;
      if (value.startsWith("★ ")) {
        d.shape(STAR, x, y - 66, 72);
        x += 92;
        text = value.slice(2);
      }
      d.text(text, x, y, { size: 84 });
      d.ctx.font = d.font(84);
      d.text(label, x + d.ctx.measureText(text).width + 24, y, { size: 42, color: MUTED });
    });
  });
}

/** o favorito número 1 grande e os outros entrando um a um, em duas colunas */
function favorites(d: Draw, retro: AnnualRetrospective, t: number) {
  const [first, ...rest] = retro.favorites;
  d.title(retro.favorites.length === 1 ? "Meu favorito" : "Meus favoritos", `de ${retro.year}`, at(t, 0, 0.5));

  const top = SAFE_TOP + 290;
  d.enter(at(t, 0.3, 0.7), 0, 40, () => {
    d.poster(first.movie.posterPath, LEFT, top, 280, 420, 10);
    const x = LEFT + 280 + 44;
    d.text("1", x, top + 130, { size: 140, color: ORANGE });
    const lastLine = d.text(first.movie.title, x, top + 220, { size: 54, maxWidth: RIGHT - x, lines: 3 });
    let y = lastLine + 56;
    if (first.movie.director) {
      d.text(first.movie.director, x, y, { size: 32, color: MUTED, maxWidth: RIGHT - x });
      y += 64;
    }
    d.marks(first.rating, first.liked, x, y, 38);
  });

  const listTop = top + 420 + 50;
  const rowHeight = (SAFE_BOTTOM - listTop) / 5;
  rest.slice(0, 9).forEach((film, i) => {
    const column = i < 5 ? 0 : 1;
    const row = i < 5 ? i : i - 5;
    const x = LEFT + column * 470;
    const y = listTop + row * rowHeight;
    d.enter(at(t, 1.3 + i * 0.4, 0.5), 0, 30, () => favoriteRow(d, film, i + 2, x, y, rowHeight - 16));
  });
}

function favoriteRow(d: Draw, film: RetrospectiveFilm, rank: number, x: number, y: number, height: number) {
  const posterH = Math.min(height, 108);
  const posterW = posterH * (2 / 3);
  d.text(String(rank), x, y + posterH / 2 + 15, { size: 42, color: ORANGE });
  d.poster(film.movie.posterPath, x + 60, y, posterW, posterH, 6);
  const tx = x + 60 + posterW + 18;
  const lastLine = d.text(film.movie.title, tx, y + 34, { size: 29, maxWidth: 450 - (tx - x), lines: 2, lineHeight: 32 });
  if (film.rating !== null) d.marks(film.rating, false, tx, lastLine + 38, 24);
}

/** filme do ano e série do ano; se só houver um, ele ganha o pôster maior */
function highlights(d: Draw, retro: AnnualRetrospective, t: number) {
  d.title("O melhor", `do meu ${retro.year}`, at(t, 0, 0.5));
  const film = retro.favorites[0];
  const series = retro.topSeries[0];
  const both = !!film && !!series;
  const top = SAFE_TOP + 300;

  if (film) {
    d.enter(at(t, 0.3, 0.7), -80, 0, () =>
      highlight(d, "Filme do ano", film.movie.posterPath, film.movie.title, film.movie.director, film.rating, film.liked, top, both),
    );
  }
  if (series) {
    d.enter(at(t, both ? 1.4 : 0.3, 0.7), 80, 0, () => seriesHighlight(d, series, both ? top + 520 : top, both));
  }
}

function seriesHighlight(d: Draw, entry: TopSeries, y: number, small: boolean) {
  const subtitle = `${entry.entries} ${entry.entries === 1 ? "registro" : "registros"} no ano`;
  highlight(d, "Série do ano", entry.series.posterPath, entry.series.name, subtitle, entry.rating, entry.liked, y, small);
}

function highlight(d: Draw, label: string, posterPath: string | null, title: string, subtitle: string | null, rating: number | null, liked: boolean, y: number, small: boolean) {
  const w = small ? 300 : 420;
  const h = w * 1.5;
  d.poster(posterPath, LEFT, y, w, h, 10);
  const x = LEFT + w + 44;
  const textTop = y + h / 2 - (small ? 90 : 120);
  d.text(label, x, textTop, { size: 34, color: MUTED });
  const lastLine = d.text(title, x, textTop + 74, { size: small ? 54 : 62, maxWidth: RIGHT - x, lines: 3 });
  let next = lastLine + 54;
  if (subtitle) {
    d.text(subtitle, x, next, { size: 30, color: MUTED, maxWidth: RIGHT - x });
    next += 62;
  }
  d.marks(rating, liked, x, next, 38);
}

/** o número de séries contando, o que foi registrado, os pôsteres das séries do ano e o dia de maratona */
function series(d: Draw, retro: AnnualRetrospective, t: number) {
  const stats = retro.seriesStats;
  if (!stats) return; // a timeline só inclui a cena com os números das séries
  d.title(retro.seriesCount === 1 ? "Minha série" : "Minhas séries", `de ${retro.year}`, at(t, 0, 0.5));

  const count = Math.round(at(t, 0.3, 1.4) * retro.seriesCount);
  d.text(String(count), LEFT - 10, SAFE_TOP + 560, { size: 260, color: ORANGE, alpha: at(t, 0.2, 0.3) });
  d.ctx.font = d.font(260);
  const countW = d.ctx.measureText(String(retro.seriesCount)).width;
  d.enter(at(t, 0.5, 0.5), 0, 20, () => {
    d.text(retro.seriesCount === 1 ? "série" : "séries", LEFT + countW + 24, SAFE_TOP + 500, { size: 56 });
    if (stats.averageRating !== null) d.marks(stats.averageRating, false, LEFT + countW + 24, SAFE_TOP + 560, 40);
  });
  d.enter(at(t, 0.9, 0.5), 0, 20, () =>
    d.text(seriesEntriesLabel(stats), LEFT, SAFE_TOP + 650, { size: 38, color: MUTED, maxWidth: RIGHT - LEFT }),
  );

  // até 4 pôsteres lado a lado, entrando um a um
  const shown = retro.topSeries.slice(0, 4);
  const gap = 24;
  const posterW = (RIGHT - LEFT - gap * 3) / 4;
  const posterH = posterW * 1.5;
  const rowTop = SAFE_TOP + 720;
  shown.forEach((entry, i) => {
    const x = LEFT + i * (posterW + gap);
    d.enter(at(t, 1.2 + i * 0.3, 0.5), 0, 40, () => {
      d.poster(entry.series.posterPath, x, rowTop, posterW, posterH, 8);
      d.text(entry.series.name, x, rowTop + posterH + 40, { size: 26, maxWidth: posterW, lines: 2, lineHeight: 30 });
    });
  });

  // dia de maratona; sem ele, o gênero das séries
  const factTop = rowTop + (shown.length > 0 ? posterH + 170 : 40);
  const binge = stats.bingeDay;
  const genre = stats.topGenres[0];
  d.enter(at(t, 2.6, 0.6), 0, 30, () => {
    if (binge) {
      d.text(`Dia de maratona · ${binge.date.slice(8, 10)}/${binge.date.slice(5, 7)}`, LEFT, factTop, { size: 34, color: MUTED });
      d.text(`${binge.entries} registros, ${binge.seriesEntries} de ${binge.series.name}`, LEFT, factTop + 64, {
        size: 46,
        color: ORANGE,
        maxWidth: RIGHT - LEFT,
        lines: 2,
        lineHeight: 54,
      });
    } else if (genre) {
      d.text("Gênero das séries", LEFT, factTop, { size: 34, color: MUTED });
      d.text(genre.name, LEFT, factTop + 72, { size: 64, color: ORANGE, maxWidth: RIGHT - LEFT });
    }
  });
}

/** as barras dos 12 meses crescendo em sequência e o mês mais cinéfilo */
function months(d: Draw, retro: AnnualRetrospective, t: number) {
  d.title(`Meu ${retro.year}`, "mês a mês", at(t, 0, 0.5));
  const busiest = busiestMonth(retro.months);
  const max = Math.max(1, ...retro.months.map((m) => m.films + m.series));

  const chartTop = SAFE_TOP + 330;
  const chartBottom = SAFE_TOP + 900;
  const gap = 14;
  const barW = (RIGHT - LEFT - gap * 11) / 12;
  const { ctx } = d;

  retro.months.forEach((m, i) => {
    const x = LEFT + i * (barW + gap);
    const grow = at(t, 0.4 + i * 0.1, 0.7);
    const total = m.films + m.series;
    const fullH = (total / max) * (chartBottom - chartTop - 50);
    const h = fullH * grow;
    if (total === 0) {
      ctx.fillStyle = "rgba(249,249,248,0.1)";
      d.roundRect(x, chartBottom - 6, barW, 6, 3);
      ctx.fill();
    } else if (h > 0) {
      // filmes embaixo em laranja, séries por cima em claro, no mesmo retângulo arredondado
      ctx.save();
      d.roundRect(x, chartBottom - h, barW, h, 8);
      ctx.clip();
      const filmsH = h * (m.films / total);
      ctx.fillStyle = ORANGE;
      ctx.fillRect(x, chartBottom - filmsH, barW, filmsH);
      ctx.fillStyle = "rgba(249,249,248,0.35)";
      ctx.fillRect(x, chartBottom - h, barW, h - filmsH);
      ctx.restore();
      d.text(String(total), x + barW / 2, chartBottom - h - 14, {
        size: 26,
        align: "center",
        color: m === busiest ? ORANGE : MUTED,
        alpha: clamp01((grow - 0.6) / 0.4),
      });
    }
    d.text(shortMonthName(m.month), x + barW / 2, chartBottom + 44, { size: 24, align: "center", color: MUTED });
  });

  if (busiest) {
    d.enter(at(t, 2.2, 0.6), 0, 30, () => {
      d.text("Mês mais cinéfilo", LEFT, chartBottom + 170, { size: 36, color: MUTED });
      const name = monthLabel(busiest.month).split(" de ")[0];
      d.text(name.charAt(0).toUpperCase() + name.slice(1), LEFT - 4, chartBottom + 290, { size: 116, color: ORANGE });
      d.text(countsLabel(busiest.films, busiest.series), LEFT, chartBottom + 360, { size: 38, color: "rgba(249,249,248,0.8)" });
    });
  }
}

/** gênero, diretor e ator do ano, e o fechamento com o @ */
function outro(d: Draw, retro: AnnualRetrospective, t: number) {
  const people = [
    retro.topGenres[0] && { label: "Gênero do ano", name: retro.topGenres[0].name },
    retro.topDirectors[0] && { label: "Diretor do ano", name: retro.topDirectors[0].name },
    retro.topActors[0] && { label: "Ator do ano", name: retro.topActors[0].name },
  ].filter((p): p is { label: string; name: string } => !!p);

  people.forEach((p, i) => {
    const y = SAFE_TOP + 150 + i * 220;
    d.enter(at(t, 0.2 + i * 0.45, 0.6), -60, 0, () => {
      d.text(p.label, LEFT, y, { size: 38, color: MUTED });
      d.text(p.name, LEFT - 2, y + 96, { size: 80, color: ORANGE, maxWidth: RIGHT - LEFT });
    });
  });

  // sem gênero, diretor nem ator, o fechamento sobe para o meio
  const closing = people.length > 0 ? SAFE_TOP + 900 : SAFE_TOP + 520;
  d.enter(at(t, people.length > 0 ? 1.8 : 0.3, 0.8), 0, 40, () => {
    d.ctx.fillStyle = "rgba(249,249,248,0.15)";
    d.ctx.fillRect(LEFT, closing, RIGHT - LEFT, 2);
    d.text("NITRATE", LEFT, closing + 130, { size: 72 });
    d.ctx.font = d.font(72);
    const w = d.ctx.measureText("NITRATE").width;
    d.ctx.fillStyle = ORANGE;
    d.ctx.beginPath();
    d.ctx.arc(LEFT + w + 18, closing + 118, 10, 0, Math.PI * 2);
    d.ctx.fill();
    d.text(`retrospectiva ${retro.year}`, LEFT, closing + 200, { size: 44, color: MUTED });
    d.text(`@${retro.username}`, LEFT, closing + 320, { size: 56 });
    d.text("nitrate.com.br", LEFT, closing + 392, { size: 38, color: ORANGE });
  });
}
