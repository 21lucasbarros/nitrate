import FilmPage from "./film-page";
import { getFilm } from "./data";

type Props = { params: Promise<{ slug: string }> };

// o filme vem do servidor: o título e a sinopse saem no HTML, sem depender da API acordar no navegador
export default async function Page({ params }: Props) {
  const movie = await getFilm((await params).slug);
  return <FilmPage initial={movie} />;
}
