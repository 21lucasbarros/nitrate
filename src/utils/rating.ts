import type { Rating } from "../types/review";

export function toRating(value: number): Rating {
  const clamped = Math.min(5, Math.max(0, value));
  const rounded = Math.round(clamped * 2) / 2;
  return rounded as Rating;
}

/** 3.5 → "★★★½", como as notas aparecem no Letterboxd, nas prévias de link e nos posts */
export function starsText(rating: number): string {
  return "★".repeat(Math.floor(rating)) + (rating % 1 ? "½" : "");
}
