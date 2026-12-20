import PersonPage from "./person-page";
import { getPerson, getScene } from "./data";

type Props = { params: Promise<{ slug: string }> };

// a pessoa vem do servidor: o nome, a biografia e a filmografia saem no HTML; a cena do topo também
export default async function Page({ params }: Props) {
  const person = await getPerson((await params).slug);
  const scene = await getScene(person);
  return <PersonPage initial={person} scene={scene} />;
}
