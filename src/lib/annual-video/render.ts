import type { AnnualRetrospective } from "../types/retrospective";
import { posterUrl } from "@/utils/poster";
import { buildMp4, type Mp4Sample } from "./mp4";
import { drawFrame, FPS, HEIGHT, posterPaths, timeline, type VideoAssets, videoDuration, WIDTH } from "./scenes";

// Vídeo da retrospectiva anual gerado no próprio aparelho: as cenas são desenhadas num canvas e
// codificadas em H.264 pelo WebCodecs (com o chip de vídeo do celular), sem passar pelo servidor.
// Sem WebCodecs (aparelhos antigos), o vídeo não aparece e ficam as imagens.

const BITRATE = 4_000_000; // teto de ~18 MB em 35 s; gráficos chapados ficam nítidos com bem menos
const KEYFRAME_EVERY = FPS * 2;

// High, Main e Baseline no nível 4.0 (cabe 1080x1920 a 30 fps): o primeiro que o aparelho aceitar
const CODECS = ["avc1.640028", "avc1.4d0028", "avc1.420028"];

function encoderConfig(codec: string): VideoEncoderConfig {
  return {
    codec,
    width: WIDTH,
    height: HEIGHT,
    bitrate: BITRATE,
    framerate: FPS,
    avc: { format: "avc" },
  };
}

/** a configuração que o aparelho consegue codificar, ou null se ele não grava o vídeo */
export async function videoSupport(): Promise<VideoEncoderConfig | null> {
  if (typeof window === "undefined" || !("VideoEncoder" in window) || !("VideoFrame" in window)) return null;
  for (const codec of CODECS) {
    try {
      const { supported, config } = await VideoEncoder.isConfigSupported(encoderConfig(codec));
      if (supported && config) return config;
    } catch {
      // codec desconhecido para este navegador: tenta o próximo
    }
  }
  return null;
}

/** a família da Geist como o next/font a registrou (ex.: "'Geist', 'Geist Fallback'") */
function geistFamily(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim();
  return value || "sans-serif";
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    // o TMDB libera CORS: sem isso o canvas fica "sujo" e o VideoFrame é recusado
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** fonte e pôsteres prontos para desenhar; pôster que não carregar vira um retângulo cinza */
export async function loadVideoAssets(retro: AnnualRetrospective): Promise<VideoAssets> {
  const font = geistFamily();
  await document.fonts.load(`600 100px ${font}`).catch(() => undefined);
  const paths = posterPaths(retro);
  const images = await Promise.all(paths.map((path) => loadImage(posterUrl(path, "w500") ?? "")));
  return { font, posters: new Map(paths.map((path, i) => [path, images[i]])) };
}

/** desenha um instante do vídeo (a prévia, antes de gravar) */
export function drawVideoFrame(canvas: HTMLCanvasElement, retro: AnnualRetrospective, assets: VideoAssets, time: number) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (ctx) drawFrame(ctx, retro, assets, timeline(retro), time);
}

interface RenderOptions {
  canvas: HTMLCanvasElement;
  config: VideoEncoderConfig;
  assets: VideoAssets;
  /** de 0 a 1 */
  onProgress?: (progress: number) => void;
}

export async function renderAnnualVideo(retro: AnnualRetrospective, { canvas, config, assets, onProgress }: RenderOptions): Promise<File> {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");

  const samples: Mp4Sample[] = [];
  // num objeto: o TypeScript não acompanha o que os callbacks do encoder mudam em variáveis soltas
  const state: { avcConfig: Uint8Array | null; failure: unknown } = { avcConfig: null, failure: null };

  const encoder = new VideoEncoder({
    output: (chunk, metadata) => {
      const description = metadata?.decoderConfig?.description;
      if (description && !state.avcConfig) {
        // cópia: o buffer do encoder pode ser reaproveitado depois
        state.avcConfig = ArrayBuffer.isView(description)
          ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength).slice()
          : new Uint8Array(description).slice();
      }
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({ data, key: chunk.type === "key", timestamp: chunk.timestamp });
    },
    error: (error) => {
      state.failure = error;
    },
  });
  encoder.configure(config);

  const scenes = timeline(retro);
  const total = videoDuration(retro) * FPS;
  const frameDuration = 1_000_000 / FPS;
  try {
    for (let i = 0; i < total; i++) {
      if (state.failure) throw state.failure;
      drawFrame(ctx, retro, assets, scenes, i / FPS);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * frameDuration), duration: Math.round(frameDuration) });
      encoder.encode(frame, { keyFrame: i % KEYFRAME_EVERY === 0 });
      frame.close();
      // não deixa a fila do encoder crescer (memória) e devolve a vez para a página não travar
      while (encoder.encodeQueueSize > 4) await new Promise((resolve) => setTimeout(resolve, 1));
      if (i % 5 === 0) {
        onProgress?.(i / total);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    await encoder.flush();
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
  if (state.failure) throw state.failure;
  if (!state.avcConfig || samples.length === 0) throw new Error("O encoder não devolveu o vídeo");
  onProgress?.(1);

  const mp4 = buildMp4({ width: WIDTH, height: HEIGHT, fps: FPS, avcConfig: state.avcConfig, samples });
  return new File([mp4], `nitrate-retrospectiva-${retro.year}.mp4`, { type: "video/mp4" });
}
