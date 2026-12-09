import { ImageResponse } from "next/og";
import { brandIconDataUri } from "@/lib/brand";

// ícones em PNG do manifest: o Android (e o empacotamento para a Play Store) pede 192 e 512, e um
// "maskable" que ele pode recortar no formato do launcher. Gerados no build, como o apple-icon.
const ICONS = {
  "icon-192.png": { size: 192, maskable: false },
  "icon-512.png": { size: 512, maskable: false },
  "maskable-512.png": { size: 512, maskable: true },
} as const;

type IconName = keyof typeof ICONS;

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(ICONS).map((icon) => ({ icon }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ icon: string }> }) {
  const { icon } = await params;
  const { size, maskable } = ICONS[icon as IconName];
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- é o desenho do PNG, não uma imagem da página
    <img src={brandIconDataUri(true, maskable)} width={size} height={size} alt="" />,
    { width: size, height: size },
  );
}
