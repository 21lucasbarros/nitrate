import SeriesDetailPage from "./series-page";
import { getSeries } from "./data";

type Props = { params: Promise<{ slug: string }> };

// a série vem do servidor: o título e a sinopse saem no HTML, sem depender da API acordar no navegador
export default async function Page({ params }: Props) {
  const series = await getSeries((await params).slug);
  return <SeriesDetailPage initial={series} />;
}
