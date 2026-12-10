import type { RottenTomatoes } from "@/lib/services/movie-service";

export type DiscoveryTab = "all" | "trending" | "acclaimed" | "world" | "gems";

export const DISCOVERY_TABS: readonly { id: DiscoveryTab; label: string }[] = [
  { id: "all", label: "Curadoria" },
  { id: "trending", label: "Em alta" },
  { id: "acclaimed", label: "Aclamados" },
  { id: "world", label: "Cinema mundial" },
  { id: "gems", label: "Joias escondidas" },
];

/** Espelha DiscoveryItemDTO: filme curado para a seção "Descubra algo novo". */
export interface DiscoveryItem {
  id: number | null;
  slug: string | null;
  tmdbId: number;
  title: string;
  releaseYear: number | null;
  releaseDate: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  overview: string | null;
  director: string | null;
  originalLanguage: string | null;
  originLabel: string | null;
  genres: string[];
  tmdbRating: number | null;
  rottenTomatoes: RottenTomatoes | null;
  nitrateRating: number | null;
  category: string;
  badge: string;
  reason: string;
}

/** Espelha DiscoveryResponseDTO: destaque editorial + grade curada + metadados da leva. */
export interface DiscoveryResponse {
  featured: DiscoveryItem | null;
  items: DiscoveryItem[];
  tab: DiscoveryTab;
  totalAvailable: number;
  updatedAt: string | null;
}
