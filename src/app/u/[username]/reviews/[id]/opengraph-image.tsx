import { ImageResponse } from "next/og";
import { apiFetch } from "@/lib/api-client";
import { fetchForMetadata } from "@/lib/seo";
import type { MovieCredits } from "@/lib/services/movie-service";
import type { MovieReview } from "@/lib/types/review";
import { CREAM, Heart, NIGHT, ORANGE, RatingNumber, Stars, loadTicketFonts } from "@/app/components/story/ticket-parts";
import { shortDate } from "@/utils/format";
import { toRating } from "@/utils/rating";
import { backdropUrl, posterUrl } from "@/utils/poster";
import { sameUsername } from "@/utils/username";

// prévia do link da review (X, WhatsApp, Discord...): a cena do filme em paisagem, com o pôster,
// o título, as estrelas e quem registrou, na mesma linguagem do Story em cena cheia
export const alt = "Registro do diário no Nitrate";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const { width: W, height: H } = size;

export default async function ReviewOpengraphImage({ params }: { params: Promise<{ username: string; id: string }> }) {
  const { username, id } = await params;
  const review = /^\d+$/.test(id) ? await fetchForMetadata<MovieReview>(`/reviews/${id}`) : null;
  const fonts = await loadTicketFonts();

  if (!review || !sameUsername(review.user.username, username)) {
    return new ImageResponse(<Fallback />, { ...size, fonts });
  }

  // a cena é um extra: sem ela, o fundo escuro com o brilho laranja
  const credits = await apiFetch<MovieCredits>(`/movies/${review.movie.id}/credits`, { next: { revalidate: 86400 } }).catch(() => null);
  const { movie, user } = review;
  const backdrop = backdropUrl(credits?.backdropPath ?? null, "w1280");
  const poster = posterUrl(movie.posterPath, "w342");
  const titleSize = movie.title.length > 34 ? 42 : movie.title.length > 20 ? 50 : 60;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", backgroundColor: NIGHT, fontFamily: "Geist" }}>
        {backdrop && (
          <img src={backdrop} alt="" width={W} height={H} style={{ position: "absolute", top: 0, left: 0, width: W, height: H, objectFit: "cover" }} />
        )}
        {/* escurece a esquerda, onde fica o texto; a direita é da cena */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: W,
            height: H,
            display: "flex",
            backgroundImage: backdrop
              ? "linear-gradient(90deg, rgba(13,14,16,0.95) 0%, rgba(13,14,16,0.8) 40%, rgba(13,14,16,0.25) 75%, rgba(13,14,16,0.1) 100%)"
              : "radial-gradient(ellipse 70% 80% at 85% 10%, rgba(255,106,28,0.25), rgba(13,14,16,0) 70%)",
          }}
        />
        {/* a base escurece por inteiro: o X põe a legenda dele ali, por cima da imagem */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: W,
            height: H,
            display: "flex",
            backgroundImage: "linear-gradient(180deg, rgba(13,14,16,0.6) 0%, rgba(13,14,16,0) 20%, rgba(13,14,16,0) 62%, rgba(13,14,16,0.9) 100%)",
          }}
        />

        {/* embaixo sobram ~130px livres para a legenda do X; o conteúdo fica no meio */}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", width: W, height: H, padding: "44px 64px 134px", color: CREAM }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", fontSize: 30, fontWeight: 600, letterSpacing: -0.8 }}>
              NITRATE
              <div style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: ORANGE, marginLeft: 5, marginTop: 8 }} />
            </div>
            <span style={{ fontFamily: "Mono", fontSize: 18, letterSpacing: 3, color: "rgba(249,249,248,0.75)" }}>
              {`SESSÃO  ${shortDate(review.watchedOn).toUpperCase()}${review.rewatch ? "  ·  REPRISE" : ""}`}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", marginTop: "auto" }}>
            {poster && (
              <img
                src={poster}
                alt=""
                width={200}
                height={300}
                style={{ width: 200, height: 300, objectFit: "cover", borderRadius: 12, boxShadow: "0 20px 50px rgba(0,0,0,0.6)" }}
              />
            )}
            <div style={{ display: "flex", flexDirection: "column", flex: 1, marginLeft: poster ? 44 : 0 }}>
              <span style={{ fontFamily: "Mono", fontSize: 22, letterSpacing: 3, color: ORANGE }}>{`@${user.username.toUpperCase()}`}</span>
              <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", marginTop: 10 }}>
                <span style={{ fontFamily: "Serif", fontWeight: 600, fontSize: titleSize, lineHeight: 1.05, letterSpacing: -1.2, maxWidth: 780 }}>
                  {movie.title}
                </span>
                {movie.releaseYear && (
                  <span style={{ marginLeft: 16, fontFamily: "Mono", fontSize: 26, color: "rgba(249,249,248,0.6)" }}>{movie.releaseYear}</span>
                )}
              </div>
              {/* a nota em destaque: estrelas grandes, o número e a curtida */}
              <div style={{ display: "flex", alignItems: "center", marginTop: 26 }}>
                {review.rating !== null ? (
                  <>
                    <Stars rating={toRating(review.rating)} size={58} emptyColor="rgba(249,249,248,0.25)" />
                    <div style={{ display: "flex", marginLeft: 24 }}>
                      <RatingNumber value={review.rating} size={60} color={CREAM} muted="rgba(249,249,248,0.6)" />
                    </div>
                  </>
                ) : (
                  <span style={{ fontFamily: "Serif", fontStyle: "italic", fontSize: 38 }}>assistido, sem nota</span>
                )}
                {review.liked && (
                  <div style={{ display: "flex", marginLeft: 26 }}>
                    <Heart size={52} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}

/** review que não existe (ou de outra pessoa na URL): só a marca */
function Fallback() {
  return (
    <div
      style={{
        width: W,
        height: H,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: NIGHT,
        backgroundImage: "radial-gradient(circle at 85% 10%, rgba(255,106,28,0.25), transparent 50%)",
        color: CREAM,
        fontFamily: "Geist",
        fontSize: 72,
        fontWeight: 600,
        letterSpacing: -2,
      }}
    >
      NITRATE
      <div style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: ORANGE, marginLeft: 8, marginTop: 20 }} />
    </div>
  );
}
