import Image from "next/image";
import { posterUrl } from "@/utils/poster";

const SIZES = {
  sm: { width: 32, height: 48, className: "w-8 h-12" },
  md: { width: 40, height: 60, className: "w-10 h-[60px]" },
};

/** pôster miniatura para linhas de lista (editores, resultados de busca) */
export function MovieThumb({ title, posterPath, size = "sm" }: { title: string; posterPath: string | null; size?: keyof typeof SIZES }) {
  const src = posterUrl(posterPath, "w185");
  const s = SIZES[size];
  return src ? (
    <Image src={src} alt="" width={s.width} height={s.height} className={`${s.className} rounded object-cover shrink-0`} />
  ) : (
    <span className={`${s.className} rounded bg-foreground/10 shrink-0 block`} title={title} />
  );
}
