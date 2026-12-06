// Peças em comum das imagens da retrospectiva (mensal e anual), no formato dos Stories.
// Tudo com estilo inline e display flex: é o que o next/og entende.

export const WIDTH = 1080;
export const HEIGHT = 1920;

export const CHARCOAL = "#1D2128";
export const ORANGE = "#FF6A1C";
export const PAPER = "#F9F9F8";
export const MUTED = "rgba(249,249,248,0.6)";

// áreas de segurança dos Stories: o Instagram cobre o topo (barra de progresso, foto e nome) e a base
// (campo de resposta), então texto só entre essas faixas; a tira de filme, decorativa, pode ocupá-las
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = 250;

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

export function FilmStrip({ frames }: { frames: string[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", backgroundColor: "#0B0D10", padding: "22px 0", gap: 22 }}>
      <Perforations />
      <div style={{ display: "flex", gap: 18, padding: "0 30px", height: 340 }}>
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
              style={{ width: 240, height: 340, objectFit: "cover", borderRadius: 6 }}
              alt=""
            />
          ))
        )}
      </div>
      <Perforations />
    </div>
  );
}

/** NITRATE com o ponto laranja, e o período à direita */
export function StoryHeader({ period }: { period: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 600, letterSpacing: -1 }}>
        NITRATE
        <div style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: ORANGE, marginLeft: 6, marginTop: 10 }} />
      </div>
      <div style={{ fontSize: 34, color: MUTED }}>{period}</div>
    </div>
  );
}

export function StoryFooter({ label, username }: { label: string; username: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 48, fontSize: 28, color: "rgba(249,249,248,0.5)" }}>
      <span>{label}</span>
      <span>{`@${username}`}</span>
    </div>
  );
}

export function Ranking({ title, items }: { title: string; items: { label: string; rating?: number | null }[] }) {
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
            {item.rating != null && <RatingValue rating={item.rating} size={24} fontSize={28} />}
          </div>
        ))
      )}
    </div>
  );
}

/** estrela e a nota em número, ex.: ★ 4,5 */
export function RatingValue({ rating, size, fontSize }: { rating: number; size: number; fontSize: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginLeft: 12, fontSize, color: "rgba(249,249,248,0.7)" }}>
      <Star size={size} />
      <span style={{ marginLeft: 6 }}>{rating.toLocaleString("pt-BR")}</span>
    </div>
  );
}

// estrela em SVG: o caractere ★ não existe na fonte usada pelo next/og
export function Star({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path
        fill={ORANGE}
        d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"
      />
    </svg>
  );
}

// coração em SVG, pelo mesmo motivo da estrela
export function Heart({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path
        fill={ORANGE}
        d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"
      />
    </svg>
  );
}
