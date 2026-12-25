const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export type PosterSize = "w185" | "w342" | "w500";
export type ProfileSize = "w185" | "h632";

function tmdbImage(path: string | null | undefined, size: string): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path.startsWith("/") ? path : `/${path}`}`;
}

/** URL do pôster no TMDB a partir do posterPath salvo no backend (ex.: "/abc.jpg"). */
export function posterUrl(path: string | null | undefined, size: PosterSize = "w342"): string | null {
  return tmdbImage(path, size);
}

/** foto de perfil de uma pessoa no TMDB */
export function profileUrl(path: string | null | undefined, size: ProfileSize = "w185"): string | null {
  return tmdbImage(path, size);
}

/** logo de um serviço de streaming no TMDB */
export function logoUrl(path: string | null | undefined): string | null {
  return tmdbImage(path, "w92");
}

/** imagem de um episódio de série no TMDB */
export function stillUrl(path: string | null | undefined): string | null {
  return tmdbImage(path, "w300");
}

/**
 * imagem de fundo (cena do filme) no TMDB; w780 para miniaturas e w1280 para prévias.
 * original fica para sceneImage("page") e para as Stories, que passam pelo satori e
 * precisam de ~3400px de largura para cobrir 1920 de altura
 */
export function backdropUrl(path: string | null | undefined, size: "w780" | "w1280" | "original" = "w1280"): string | null {
  return tmdbImage(path, size);
}

export type SceneKind = "page" | "faded";
export type SceneImage = { src: string | null; quality: 75 | 85 };

/*
 * cada variante custa CPU do sharp na VPS. Cena visível (65% de opacidade ou mais) fica em
 * original: no Retina, um w1280 esticado perde a textura (tecido, granulado), e o teto de
 * 2048 do deviceSizes já corta a variante mais cara. Esmaecida (até 35%) vai em w1280 q75,
 * porque o gradiente e a opacidade escondem a diferença. As qualidades precisam estar em
 * images.qualities do next.config
 */
const SCENES = {
  page: { size: "original", quality: 85 },
  faded: { size: "w1280", quality: 75 },
} as const;

/** cena de fundo de uma página para o next/image: src e quality de acordo com o destaque */
export function sceneImage(path: string | null | undefined, kind: SceneKind): SceneImage {
  const { size, quality } = SCENES[kind];
  return { src: backdropUrl(path, size), quality };
}
