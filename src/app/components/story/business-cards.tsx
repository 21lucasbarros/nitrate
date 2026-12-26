/**
 * Easter egg de Psicopata Americano no Story da review (next/og): a review vira um par de cartões
 * de visita, a frente com o nome e o filme, o verso com o texto. Só estilos inline e flex.
 */

import { loadGoogleFont } from "@/lib/og-fonts";
import type { MovieReview } from "@/lib/types/review";
import { shortDate } from "@/utils/format";
import { toRating } from "@/utils/rating";
import { stripMarkup } from "@/utils/review-markup";
import { STORY_HEIGHT as HEIGHT, STORY_WIDTH as WIDTH } from "./ticket-parts";

const BONE = "#EEE8D5"; // "bone", o off-white sutil do cartão
const CARD_INK = "#1C1A16";
const CARD_SOFT = "rgba(28,26,22,0.74)";
const CARD_W = 960;
const CARD_H = 549; // proporção de um cartão de visita (3,5 x 2 polegadas)
const REVIEW_MAX = 340;

/** Cinzel nas maiúsculas gravadas (com números alinhados) e Cormorant itálica no texto corrido */
export async function loadBusinessCardFonts() {
  const [caps, italic] = await Promise.all([
    loadGoogleFont("Cinzel:wght@600"),
    loadGoogleFont("Cormorant+Garamond:ital,wght@1,600"),
  ]);
  return [
    caps && { name: "Caps", data: caps, weight: 600 as const, style: "normal" as const },
    italic && { name: "Text", data: italic, weight: 600 as const, style: "italic" as const },
  ].filter((f): f is NonNullable<typeof f> => Boolean(f));
}

/** frente: nome, cargo e o filme, como o cartão do Bateman; verso: a review */
export function BusinessCards({ review }: { review: MovieReview }) {
  const { movie, user } = review;
  // com spoiler, o texto não vai para a imagem
  const text = review.text && !review.spoiler ? stripMarkup(review.text).replace(/\s+/g, " ").trim() : "";
  const excerpt = text.length > REVIEW_MAX ? `${text.slice(0, REVIEW_MAX).replace(/\s+\S*$/, "")}…` : text;
  const rating = review.rating !== null ? toRating(review.rating) : null;
  const first = user.name.trim().split(/\s+/)[0];
  const firstName = first.charAt(0).toUpperCase() + first.slice(1);

  return (
    <div
      style={{
        width: WIDTH,
        height: HEIGHT,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        backgroundColor: "#0B0B0A",
        backgroundImage: "radial-gradient(ellipse 75% 50% at 50% 46%, #2B2925 0%, #141311 45%, #0B0B0A 80%)",
        color: BONE,
      }}
    >
      <span style={{ marginTop: 160, fontFamily: "Caps", fontSize: 32, letterSpacing: 9, color: "rgba(238,232,213,0.86)" }}>
        LET&apos;S SEE PAUL ALLEN&apos;S CARD.
      </span>
      <div style={{ display: "flex", width: 120, height: 2, marginTop: 26, backgroundColor: "rgba(238,232,213,0.3)" }} />

      {/* frente; a inclinação é pequena, porque girar serrilha o texto */}
      <div style={{ ...cardStyle, marginTop: 90, transform: "rotate(-1.2deg)" }}>
        <Watermark />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <span style={{ fontSize: 26, letterSpacing: 3 }}>
            {rating !== null ? `NOTA ${rating.toLocaleString("pt-BR")} / 5` : "SEM NOTA"}
          </span>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span style={{ fontSize: 26, letterSpacing: 5 }}>NITRATE</span>
            <span style={{ marginTop: 4, fontSize: 22, letterSpacing: 3, color: CARD_SOFT }}>CRÍTICAS &amp; AQUISIÇÕES</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 64 }}>
          <span style={{ fontSize: 60, letterSpacing: 10, textAlign: "center" }}>{user.name.toUpperCase()}</span>
          <span style={{ marginTop: 14, fontSize: 26, letterSpacing: 7, color: CARD_SOFT }}>CRÍTICO DE CINEMA</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "auto", fontSize: 24, letterSpacing: 3, textAlign: "center" }}>
          <span>{[movie.title.toUpperCase(), movie.releaseYear].filter(Boolean).join("  ·  ")}</span>
          <span style={{ marginTop: 6, color: CARD_SOFT }}>
            {`${shortDate(review.watchedOn).toUpperCase()}  ·  @${user.username.toUpperCase()}`}
          </span>
        </div>
      </div>

      {/* verso: a review */}
      <div style={{ ...cardStyle, marginTop: 64, transform: "rotate(0.8deg)", alignItems: "center" }}>
        <Watermark />
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", width: 56, height: 1.5, backgroundColor: CARD_SOFT }} />
          <span style={{ margin: "0 20px", fontSize: 22, letterSpacing: 6, color: CARD_SOFT }}>A REVIEW</span>
          <div style={{ display: "flex", width: 56, height: 1.5, backgroundColor: CARD_SOFT }} />
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          <span
            style={{
              maxWidth: CARD_W - 120,
              fontFamily: "Text",
              fontStyle: "italic",
              fontSize: !excerpt ? 38 : excerpt.length > 160 ? 34 : 42,
              lineHeight: 1.32,
              textAlign: "center",
            }}
          >
            {excerpt
              ? `“${excerpt}”`
              : review.text
                ? "Contém spoilers. Discreto. Elegante. Leia no Nitrate."
                : "Sem review. Só a nota. Impressionante. Muito bom gosto."}
          </span>
        </div>
        <span style={{ alignSelf: "flex-end", fontFamily: "Text", fontStyle: "italic", fontSize: 32 }}>{`— ${firstName}`}</span>
      </div>

      <span
        style={{
          marginTop: "auto",
          maxWidth: 900,
          fontFamily: "Text",
          fontStyle: "italic",
          fontSize: 38,
          lineHeight: 1.35,
          textAlign: "center",
          color: "rgba(238,232,213,0.86)",
        }}
      >
        “Look at that subtle off-white coloring. The tasteful thickness of it. Oh, my God. It even has a watermark.”
      </span>
      <span style={{ marginTop: 30, marginBottom: 140, fontFamily: "Caps", fontSize: 22, letterSpacing: 10, color: "rgba(238,232,213,0.5)" }}>
        NITRATE
      </span>
    </div>
  );
}

/** a marca-d'água da fala do filme: um N enorme, quase invisível, no meio do cartão */
function Watermark() {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: CARD_W,
        height: CARD_H,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Caps",
        fontSize: 520,
        color: "rgba(28,26,22,0.028)",
        textShadow: "none",
      }}
    >
      N
    </div>
  );
}

const cardStyle = {
  position: "relative" as const,
  width: CARD_W,
  height: CARD_H,
  display: "flex",
  flexDirection: "column" as const,
  padding: "46px 56px",
  backgroundColor: BONE,
  backgroundImage: "linear-gradient(135deg, #F5F0E0 0%, #EAE3CE 55%, #E2DAC2 100%)",
  fontFamily: "Caps",
  color: CARD_INK,
  // o relevo da impressão gravada
  textShadow: "0 1px 0 rgba(255,255,255,0.65)",
  borderRadius: 5,
  boxShadow: "0 50px 90px rgba(0,0,0,0.6), 0 14px 28px rgba(0,0,0,0.45)",
};
