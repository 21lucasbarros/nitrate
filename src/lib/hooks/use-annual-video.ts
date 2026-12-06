import { useCallback, useEffect, useRef, useState } from "react";
import type { AnnualRetrospective } from "../types/retrospective";
import type { VideoAssets } from "../annual-video/scenes";
import { drawVideoFrame, loadVideoAssets, renderAnnualVideo, videoSupport } from "../annual-video/render";

type Status = "idle" | "rendering" | "done" | "failed";

// instante da abertura usado como prévia antes de gerar (o ano já está na tela)
const PREVIEW_TIME = 2.4;

/**
 * Vídeo da retrospectiva anual, gerado no aparelho. `active`: a aba do vídeo está aberta (só então
 * carrega a fonte e os pôsteres e desenha a prévia no canvas de `canvasRef`).
 * `supported` é null enquanto testa o aparelho e false quando ele não grava vídeo.
 */
export function useAnnualVideo(retro: AnnualRetrospective, active: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [config, setConfig] = useState<VideoEncoderConfig | null | undefined>(undefined);
  const [assets, setAssets] = useState<VideoAssets | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    videoSupport().then((result) => {
      if (!cancelled) setConfig(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!active || !config || assets) return;
    let cancelled = false;
    loadVideoAssets(retro).then((loaded) => {
      if (!cancelled) setAssets(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [active, config, assets, retro]);

  // prévia: um quadro da abertura no canvas, até gerar o vídeo
  useEffect(() => {
    if (active && assets && status === "idle" && canvasRef.current) {
      drawVideoFrame(canvasRef.current, retro, assets, PREVIEW_TIME);
    }
  }, [active, assets, status, retro]);

  // libera o vídeo da memória quando ele é trocado ou a página sai
  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  const start = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!config || !assets || !canvas) return;
    setStatus("rendering");
    setProgress(0);
    try {
      const video = await renderAnnualVideo(retro, { canvas, config, assets, onProgress: setProgress });
      setFile(video);
      setUrl(URL.createObjectURL(video));
      setStatus("done");
    } catch {
      setStatus("failed");
    }
  }, [config, assets, retro]);

  return {
    supported: config === undefined ? null : config !== null,
    ready: assets !== null,
    status,
    progress,
    file,
    url,
    canvasRef,
    start,
  };
}
