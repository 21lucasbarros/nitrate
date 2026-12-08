import PersonPage from "./person-page";
import { getPerson } from "./data";

type Props = { params: Promise<{ slug: string }> };

// a pessoa vem do servidor: o nome, a biografia e a filmografia saem no HTML
export default async function Page({ params }: Props) {
  const person = await getPerson((await params).slug);
  return <PersonPage initial={person} />;
}
