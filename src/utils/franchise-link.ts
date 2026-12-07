/** Página da franquia: /franquia/toy-story. */
export function franchiseHref(franchise: { slug: string }): string {
  return `/franquia/${franchise.slug}`;
}
