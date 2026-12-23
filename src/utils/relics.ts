import {
  AlienIcon,
  BirdIcon,
  BombIcon,
  BugIcon,
  CircleIcon,
  CompassIcon,
  CrosshairIcon,
  DnaIcon,
  EyeIcon,
  FilmReelIcon,
  FlameIcon,
  FootprintsIcon,
  GlobeIcon,
  HandIcon,
  HandshakeIcon,
  HeartIcon,
  HourglassIcon,
  LightningIcon,
  MagicWandIcon,
  MartiniIcon,
  MoonIcon,
  PillIcon,
  RobotIcon,
  RocketIcon,
  SpeedometerIcon,
  SpiralIcon,
  StackIcon,
  StairsIcon,
  StarFourIcon,
  TreasureChestIcon,
  type Icon,
} from "@phosphor-icons/react";

import type { Achievement } from "@/types/person";

/**
 * Relíquias: as conquistas de franquia. Cada saga conhecida tem uma relíquia com nome de fã, a
 * referência que ela lembra e uma cena do filme com o elemento da referência; algumas têm também
 * uma relíquia secreta, que só aparece depois de conquistada (o critério é conferido no backend,
 * em ReliquiaSecreta). As outras franquias ficam com a relíquia geral, com o nome da franquia, uma
 * frase e um ícone.
 */
export type RelicTone = "amber" | "orange" | "rose" | "violet" | "sky" | "emerald" | "slate";

export interface Relic {
  name: string;
  description: string; // a referência
  icon: Icon; // na relíquia geral, e enquanto a cena não carrega
  tone: RelicTone; // a cor do aro e dos textos
  image?: RelicScene;
}

/**
 * A cena que representa a relíquia: um backdrop do TMDB (o mesmo acervo das cenas do perfil),
 * recortado em círculo. `x` e `y` são o object-position, de 0 a 100 (50 por padrão).
 */
export interface RelicScene {
  path: string;
  x?: number;
  y?: number;
  alt: string; // o que aparece na cena e de qual filme
}

export interface SecretRelic extends Relic {
  criterion: string; // o desafio, que só aparece depois de conquistada
}

interface FranchiseRelics {
  main: Relic;
  secret?: SecretRelic;
}

// Rocky e Creed dividem a relíquia, cada um com a sua cena
const GOING_THE_DISTANCE: Omit<Relic, "image"> = {
  name: "Going the Distance",
  description: "A determinação de Rocky e a icônica escadaria da Filadélfia.",
  icon: StairsIcon,
  tone: "rose",
};

// pelo id da coleção no TMDB (não pelo endereço, que sai do nome e pode mudar). O MCU e o DCU não
// têm coleção no TMDB: usam os ids sintéticos do catálogo do backend (resources/catalogo/franquias.json)
const RELICS: Record<number, FranchiseRelics> = {
  9000000001: {
    main: { name: "Eu Sou o Homem de Ferro", description: "A frase que fecha a Saga do Infinito e abre o resto.", icon: RobotIcon, tone: "rose" },
  },
  9000000002: {
    main: { name: "Olhe para Cima", description: "A esperança do novo universo, do Comando das Criaturas ao Homem do Amanhã.", icon: StarFourIcon, tone: "sky" },
  },
  399: {
    main: { name: "Se Sangra, Podemos Caçá-lo", description: "A regra do Predador diante de uma presa nova.", icon: CrosshairIcon, tone: "emerald" },
  },
  9485: {
    main: { name: "Pela Família", description: "A frase que virou o lema da saga desde o primeiro filme.", icon: SpeedometerIcon, tone: "orange" },
  },
  // ficção científica
  726871: {
    main: { name: "Kwisatz Haderach", image: { path: "/o869RihWTdTyBcEZBjz0izvEsVf.jpg", alt: "o verme da areia, Duna: Parte Dois" }, description: "A profecia dos Fremen e o destino de Paul Atreides.", icon: EyeIcon, tone: "orange" },
    secret: {
      name: "Muad'Dib", image: { path: "/4pyIEonh7zVlVNkWVWSmZeAw8qN.jpg", x: 45, alt: "o rato do deserto, Duna" },
      description: "O nome que Paul escolhe entre os Fremen: o rato do deserto, desenhado na segunda lua.",
      criterion: "Viu a saga inteira e deu nota a todos os filmes",
      icon: MoonIcon,
      tone: "orange",
    },
  },
  10: {
    main: { name: "Que a Força Esteja com Você", image: { path: "/f8kWCqxMALMq03JFvWeJ6rrZAu6.jpg", x: 62, alt: "Luke e o sabre de luz, Uma Nova Esperança" }, description: "A Força e os Jedi.", icon: StarFourIcon, tone: "sky" },
    secret: {
      name: "I Am Your Father", image: { path: "/zLCJolsaMJQGznNm9PmBWzX4Cqk.jpg", alt: "Darth Vader em Bespin, O Império Contra-Ataca" },
      description: "A revelação de Darth Vader em O Império Contra-Ataca.",
      criterion: "Completou a trilogia original",
      icon: HandIcon,
      tone: "rose",
    },
  },
  2344: {
    main: { name: "Não Existe Colher", image: { path: "/y0jFVsgbvPE3AJqNxIPRhM7pWrO.jpg", alt: "o código verde, Matrix" }, description: "A conversa de Neo com o menino na sala do Oráculo.", icon: SpiralIcon, tone: "emerald" },
    secret: {
      name: "Escolha a Pílula Vermelha", image: { path: "/bFrAd2tAgmuS81EOSrNobqZ0eks.jpg", alt: "as pílulas nas mãos de Morpheus, Matrix" },
      description: "Morpheus oferece a verdade, e depois dela não há volta.",
      criterion: "Viu a franquia completa, na ordem de lançamento",
      icon: PillIcon,
      tone: "rose",
    },
  },
  8091: {
    main: { name: "No Espaço, Ninguém Pode Ouvir Você Gritar", image: { path: "/bJQ7zl9VtY4UUwTfOlMddwdrdhL.jpg", alt: "o xenomorfo, Alien" }, description: "O slogan original e o terror espacial.", icon: AlienIcon, tone: "violet" },
  },
  264: {
    main: { name: "1,21 Gigawatts!", image: { path: "/mh2f2iwNgoGwDzjmjspszW6oesU.jpg", alt: "o DeLorean, De Volta para o Futuro" }, description: "A energia necessária para o DeLorean viajar no tempo.", icon: LightningIcon, tone: "amber" },
    secret: {
      name: "88 MPH", image: { path: "/877f7BJivcS7Gz13WnHxMI1sSD7.jpg", alt: "o DeLorean e os rastros de fogo, De Volta para o Futuro" },
      description: "A velocidade em que o DeLorean atravessa o tempo.",
      criterion: "Viu a trilogia em um único dia",
      icon: SpeedometerIcon,
      tone: "orange",
    },
  },
  528: {
    main: { name: "I'll Be Back", image: { path: "/4T7AizDnNLr2RcDLIZk32ZDVLYg.jpg", x: 60, alt: "o olho vermelho do T-800, O Exterminador do Futuro" }, description: "A frase mais icônica do T-800.", icon: RobotIcon, tone: "rose" },
  },

  // fantasia e aventura
  119: {
    main: { name: "Um Anel para a Todos Governar", image: { path: "/lqfPg1CAJezp3iwtQghl0skDwbm.jpg", alt: "o Um Anel e a inscrição, A Sociedade do Anel" }, description: "O Um Anel e a inscrição em língua negra.", icon: CircleIcon, tone: "amber" },
    secret: {
      name: "Um Hobbit Não Tem Pressa", image: { path: "/f8mt9BgMbMzEh6JcyvDnCt5vEuS.jpg", alt: "a porta redonda de Bolsão, O Retorno do Rei" },
      description: "Nenhuma pressa de ir embora da Terra-média.",
      criterion: "Viu a trilogia mais de uma vez",
      icon: FootprintsIcon,
      tone: "emerald",
    },
  },
  1241: {
    main: { name: "Sempre", image: { path: "/3Nbe2VOAAzsOyQOAhlXEK7FdvqM.jpg", x: 62, alt: "a corça, Relíquias da Morte Parte 1" }, description: "A memória de Snape e seu amor por Lily.", icon: MagicWandIcon, tone: "violet" },
  },
  295: {
    main: { name: "Código dos Piratas", image: { path: "/1NB3aNueSknU2aLxxyuOkrMqOCQ.jpg", alt: "Jack Sparrow, A Maldição do Pérola Negra" }, description: "O código pirata e a bússola de Jack Sparrow.", icon: CompassIcon, tone: "amber" },
  },
  328: {
    main: { name: "A Vida Encontra um Caminho", image: { path: "/79bJL9ydAMYVltuNTt4VhxORqIz.jpg", x: 85, alt: "o T-rex, Jurassic Park" }, description: "A famosa frase de Ian Malcolm.", icon: DnaIcon, tone: "emerald" },
  },
  84: {
    main: { name: "Fortune and Glory", image: { path: "/c7Mjuip0jfHLY7x8ZSEriRj45cu.jpg", x: 62, alt: "o ídolo dourado, Os Caçadores da Arca Perdida" }, description: "A obsessão de Indiana Jones por aventuras e descobertas.", icon: TreasureChestIcon, tone: "amber" },
  },
  131635: {
    main: { name: "A Esperança", image: { path: "/tPQkMOMdbQnyt0m5uy6CKg0M1Fa.jpg", alt: "o broche do Tordo, Em Chamas" }, description: "O símbolo do Tordo e a revolução de Panem.", icon: BirdIcon, tone: "orange" },
  },

  // super-heróis (a trilogia do Sam Raimi; as outras coleções do Homem-Aranha são outras franquias)
  556: {
    main: { name: "Com Grandes Poderes...", image: { path: "/82mbW0pVU61ehJOpLEULQfnIB0J.jpg", alt: "o Homem-Aranha lançando a teia, Homem-Aranha" }, description: "A frase do Tio Ben e o legado do herói.", icon: BugIcon, tone: "rose" },
  },

  // ação, suspense e drama
  87359: {
    main: { name: "Your Mission, Should You Choose to Accept It", image: { path: "/pA5WfUBhcbltWQcaj96KdecWtB5.jpg", alt: "o pavio aceso, Missão: Impossível" }, description: "As mensagens que se autodestroem.", icon: BombIcon, tone: "sky" },
  },
  1575: {
    main: { ...GOING_THE_DISTANCE, image: { path: "/gN8LLUGR66vp90xkxCt1CYu77hz.jpg", alt: "Rocky no alto da escadaria, Rocky: Um Lutador" } },
  },
  553717: {
    main: { ...GOING_THE_DISTANCE, image: { path: "/2GpSW3hMCxGWdZvJ0W8GgMfCnEK.jpg", alt: "Adonis treinando pelas ruas, Creed" } },
  },
  8945: {
    main: { name: "Witness Me!", image: { path: "/itrArRxxf2WihWkZUDZoxSq2LBN.jpg", alt: "Nux, o War Boy, Estrada da Fúria" }, description: "O grito dos War Boys.", icon: FlameIcon, tone: "orange" },
  },
  230: {
    main: { name: "I'll Make Him an Offer He Can't Refuse", image: { path: "/l9pBih8Cw5iro9Usa5JyRX2iFaB.jpg", alt: "Don Vito Corleone, O Poderoso Chefão" }, description: "A frase de Don Vito Corleone.", icon: HandshakeIcon, tone: "slate" },
  },

  // animação
  10194: {
    main: { name: "Ao Infinito e Além!", image: { path: "/1pFGRMwuVPcbk0fHeV5IFCj7w8W.jpg", alt: "Buzz Lightyear voando, Toy Story" }, description: "A frase característica de Buzz Lightyear.", icon: RocketIcon, tone: "sky" },
  },
  2150: {
    main: { name: "Ogro Não É Cebola", image: { path: "/zsEvEcdY40alcaPd3cBtr6ouD30.jpg", alt: "Shrek" }, description: "A explicação de Shrek sobre as camadas de uma cebola.", icon: StackIcon, tone: "emerald" },
  },
};

// as franquias sem relíquia própria ficam com o nome delas e uma frase, pelo endereço
const FRANCHISE_LINES: Record<string, string> = {
  "o-hobbit": "Lá e de volta outra vez.",
  "o-cavaleiro-das-trevas": "O herói que Gotham merece.",
  "john-wick": "Sim, ele está de volta.",
  "velozes-furiosos": "É tudo pela família.",
};

/** a relíquia de uma franquia (pelo id da coleção), com a geral para as que não têm uma própria */
export function franchiseRelic(franchise: { tmdbCollectionId: number | null; slug?: string | null; name: string }): Relic {
  const own = franchise.tmdbCollectionId === null ? undefined : RELICS[franchise.tmdbCollectionId];
  if (own) return own.main;
  return {
    name: franchise.name,
    description: (franchise.slug && FRANCHISE_LINES[franchise.slug]) || "Maratona completa, do primeiro ao último.",
    icon: FilmReelIcon,
    tone: "slate",
  };
}

/** a relíquia secreta da franquia, se ela tem uma */
export function secretRelic(tmdbCollectionId: number | null): SecretRelic | null {
  return (tmdbCollectionId !== null && RELICS[tmdbCollectionId]?.secret) || null;
}

// as relíquias de era (o mesmo papel com atores diferentes), pela coleção e pelo nome do ator
const ERA_RELICS: Record<number, Record<string, Relic>> = {
  645: {
    "Sean Connery": { name: "Bond. James Bond.", description: "A apresentação mais famosa do cinema, no primeiro 007.", icon: MartiniIcon, tone: "amber" },
    "George Lazenby": { name: "Temos Todo o Tempo do Mundo", description: "A última frase de 007: A Serviço Secreto de Sua Majestade.", icon: HourglassIcon, tone: "sky" },
    "Roger Moore": { name: "Ninguém Faz Melhor", description: "Nobody Does It Better, o tema de O Espião Que Me Amava.", icon: HeartIcon, tone: "rose" },
    "Timothy Dalton": { name: "Permissão para Matar", description: "O Bond que larga o MI6 por vingança.", icon: CrosshairIcon, tone: "slate" },
    "Pierce Brosnan": { name: "O Mundo Não É o Bastante", description: "O lema da família Bond.", icon: GlobeIcon, tone: "emerald" },
    "Daniel Craig": { name: "Batido, Não Mexido", description: "Pareço me importar? A resposta de Bond ao barman em Cassino Royale.", icon: MartiniIcon, tone: "orange" },
  },
};

/**
 * A relíquia de uma era: a própria, nas franquias que têm; nas outras, "Era Fulano" com o emblema
 * da franquia.
 */
export function eraRelic(era: { franchiseTmdbId: number | null; actorName: string; character?: string | null }): Relic {
  const own = era.franchiseTmdbId === null ? undefined : ERA_RELICS[era.franchiseTmdbId]?.[era.actorName];
  if (own) return own;
  const franchise = era.franchiseTmdbId === null ? undefined : RELICS[era.franchiseTmdbId]?.main;
  return {
    name: `Era ${era.actorName}`,
    description: era.character ? `Todos os filmes de ${era.actorName} como ${era.character}.` : `Todos os filmes de ${era.actorName}.`,
    icon: franchise?.icon ?? FilmReelIcon,
    tone: franchise?.tone ?? "slate",
  };
}

/** a relíquia de uma conquista de franquia (a completa, a secreta ou a de uma era) */
export function achievementRelic(achievement: Omit<Achievement, "id">): Relic & { criterion: string } {
  const { person } = achievement;
  if (achievement.type === "ERA_COMPLETA") {
    const relic = eraRelic({ franchiseTmdbId: achievement.franchiseTmdbId ?? null, actorName: person.name });
    const films = achievement.films === 1 ? "o filme" : `todos os ${achievement.films} filmes`;
    return { ...relic, criterion: `Viu ${films} da era ${person.name}` };
  }
  if (achievement.type === "RELIQUIA_SECRETA") {
    const secret = secretRelic(person.tmdbId);
    if (secret) return secret;
  }
  const relic = franchiseRelic({ tmdbCollectionId: person.tmdbId, slug: person.slug, name: person.name });
  return { ...relic, criterion: `Viu todos os ${achievement.films} filmes de ${person.name}` };
}

/** "Lendária · 0,8% do Nitrate"; nulo sem a raridade (backend antigo) */
export function rarityLabel(rarity: number | null | undefined): string | null {
  if (rarity === null || rarity === undefined) return null;
  const tier = rarity <= 1 ? "Lendária" : rarity <= 5 ? "Rara" : rarity <= 20 ? "Incomum" : "Comum";
  const percent = rarity < 1 ? "menos de 1%" : `${Math.round(rarity).toLocaleString("pt-BR")}%`;
  return `${tier} · ${percent} do Nitrate`;
}
