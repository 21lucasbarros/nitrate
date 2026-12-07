import Image from "next/image";

import { backdropUrl } from "@/utils/poster";
import type { Relic, RelicTone } from "@/utils/relics";

// classes inteiras (o Tailwind só gera as que aparecem escritas no código)
export const RELIC_TONES: Record<RelicTone, { medal: string; icon: string; text: string; ring: string; glow: string }> = {
  amber: { medal: "from-amber-200 via-amber-400 to-amber-700", icon: "text-amber-950", text: "text-amber-300", ring: "ring-amber-300/35", glow: "from-amber-300/15" },
  orange: { medal: "from-orange-200 via-orange-400 to-orange-800", icon: "text-orange-950", text: "text-orange-300", ring: "ring-orange-300/35", glow: "from-orange-400/15" },
  rose: { medal: "from-rose-200 via-rose-400 to-rose-800", icon: "text-rose-950", text: "text-rose-300", ring: "ring-rose-300/35", glow: "from-rose-400/15" },
  violet: { medal: "from-violet-200 via-violet-400 to-violet-800", icon: "text-violet-950", text: "text-violet-300", ring: "ring-violet-300/35", glow: "from-violet-400/15" },
  sky: { medal: "from-sky-100 via-sky-400 to-sky-800", icon: "text-sky-950", text: "text-sky-300", ring: "ring-sky-300/35", glow: "from-sky-400/15" },
  emerald: { medal: "from-emerald-100 via-emerald-400 to-emerald-800", icon: "text-emerald-950", text: "text-emerald-300", ring: "ring-emerald-300/35", glow: "from-emerald-400/15" },
  slate: { medal: "from-slate-100 via-slate-400 to-slate-700", icon: "text-slate-900", text: "text-slate-300", ring: "ring-slate-300/30", glow: "from-slate-300/10" },
};

const SIZES = {
  xs: { box: "size-5", px: 20, icon: 11, inner: "inset-[2px]" },
  sm: { box: "size-9", px: 36, icon: 17, inner: "inset-[3px]" },
  md: { box: "size-16", px: 64, icon: 28, inner: "inset-[5px]" },
  lg: { box: "size-20", px: 80, icon: 36, inner: "inset-1.5" },
};

/**
 * O emblema de uma relíquia: a cena do filme recortada em círculo, dentro de um aro com a cor da
 * relíquia (a geral, sem cena, fica com o ícone). `locked` (ainda não conquistada) fica em preto e
 * branco e apagada; `secret` ganha a borda tracejada das secretas.
 */
export function RelicEmblem({
  relic,
  size = "md",
  locked = false,
  secret = false,
}: {
  relic: Relic;
  size?: keyof typeof SIZES;
  locked?: boolean;
  secret?: boolean;
}) {
  const tone = RELIC_TONES[relic.tone];
  const { box, px, icon, inner } = SIZES[size];
  const Icon = relic.icon;
  const scene = relic.image ? backdropUrl(relic.image.path, "w780") : null;

  return (
    <span
      title={relic.image?.alt}
      className={`relative inline-flex shrink-0 rounded-full bg-linear-to-br ${size === "xs" ? "p-px" : size === "sm" ? "p-[2px]" : "p-[3px]"} ${box} ${
        locked ? "from-foreground/15 to-foreground/5" : `${tone.medal} shadow-lg`
      }`}
    >
      <span className="relative flex size-full items-center justify-center overflow-hidden rounded-full bg-surface">
        {scene ? (
          <Image
            src={scene}
            alt=""
            fill
            sizes={`${px}px`}
            className={`object-cover ${locked ? "grayscale opacity-40" : ""}`}
            style={{ objectPosition: `${relic.image!.x ?? 50}% ${relic.image!.y ?? 50}%` }}
          />
        ) : (
          <span
            className={`absolute inset-0 bg-linear-to-br ${locked ? "from-foreground/15 to-foreground/5" : tone.medal}`}
          />
        )}
        {!scene && (
          <Icon
            size={icon}
            weight={locked ? "regular" : "fill"}
            className={`relative ${locked ? "text-brand-slate/60" : tone.icon}`}
          />
        )}
        {/* brilho do vidro da medalha */}
        <span aria-hidden className="absolute inset-0 rounded-full bg-linear-to-b from-white/15 via-transparent to-black/30" />
      </span>
      {secret && (
        <span aria-hidden className={`absolute rounded-full border-[1.5px] border-dashed border-white/55 ${inner}`} />
      )}
    </span>
  );
}
