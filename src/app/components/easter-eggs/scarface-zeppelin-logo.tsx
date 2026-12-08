import { Silkscreen } from "next/font/google";

// fonte de pixels, como o letreiro "THE WORLD IS YOURS..." do adesivo do dirigível
const pixel = Silkscreen({ weight: "400", subsets: ["latin"], display: "swap" });

const HULL =
  "M12 58 C12 41 40 29 81 27 L143 27 C177 28 202 36 216 47 C224 53 228 56 229 58 C228 60 224 64 216 69 C202 80 177 88 143 89 L81 89 C40 87 12 75 12 58 Z";

/**
 * Easter egg de Scarface: a logo vira o dirigível do filme, com "THE WORLD IS YOURS..."
 * na lateral. O contorno claro faz o recorte de adesivo sobre o fundo escuro.
 */
export function ScarfaceZeppelinLogo() {
  return (
    <span
      title="The world is yours. — Scarface"
      className="relative inline-flex -rotate-[3deg] select-none animate-[logo-egg-in_400ms_ease-out]"
    >
      <span className="animate-[zeppelin-drift_4.5s_ease-in-out_infinite] motion-reduce:animate-none">
        <svg
          viewBox="0 6 300 100"
          aria-hidden="true"
          className={`${pixel.className} h-auto w-[96px] min-[360px]:w-[124px] sm:w-[148px] overflow-visible`}
        >
          <defs>
            {/* um leve volume no casco, sem perder o preto chapado do adesivo */}
            <linearGradient id="scarface-zeppelin-hull" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#232529" />
              <stop offset="0.42" stopColor="#0B0C0E" />
              <stop offset="1" stopColor="#050607" />
            </linearGradient>

            {/* as peças do dirigível: o contorno é aplicado no conjunto, como um adesivo recortado */}
            <g id="scarface-zeppelin-shape">
              {/* estabilizador vertical de cima */}
              <path d="M199 42 L211 14 L242 16 L238 44 Z" />
              {/* estabilizador vertical de baixo */}
              <path d="M205 68 L240 66 L238 101 L211 96 Z" />
              {/* estabilizador horizontal, visto de lado */}
              <path d="M228 53 L258 56 L255 62 L228 60 Z" />
              <path d={HULL} />
              {/* gôndola sob a barriga */}
              <path d="M94 86 L142 86 L140 100 C135 105 103 105 98 99 Z" />
              {/* motor perto da cauda */}
              <path d="M150 90 L166 90 L166 96 L150 96 Z" />
            </g>
          </defs>

          {/* recorte claro em volta de tudo */}
          <use
            href="#scarface-zeppelin-shape"
            fill="#D9DBDE"
            stroke="#D9DBDE"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* preenchimento escuro por cima, deixando só a borda de fora */}
          <use href="#scarface-zeppelin-shape" fill="#08090B" />

          {/* casco */}
          <path d={HULL} fill="url(#scarface-zeppelin-hull)" />

          {/* reflexo no alto do casco */}
          <path
            d="M28 52 C34 41 55 32 82 31 L146 31 C172 32 192 38 206 47"
            fill="none"
            stroke="#5A5E65"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* janelas acesas da gôndola */}
          <g fill="#F2C94C" opacity="0.75">
            <rect x="103" y="93" width="4" height="3.5" rx="1" />
            <rect x="111" y="93" width="4" height="3.5" rx="1" />
            <rect x="119" y="93" width="4" height="3.5" rx="1" />
            <rect x="127" y="93" width="4" height="3.5" rx="1" />
          </g>

          {/* luz piscando sob a cauda */}
          <circle
            cx="170"
            cy="98"
            r="2"
            fill="#FF7A33"
            className="animate-[zeppelin-beacon_2.4s_ease-in-out_infinite] motion-reduce:animate-none"
          />

          {/* o letreiro do filme */}
          <g fill="#F2F3F4" textAnchor="middle" letterSpacing="1">
            <text x="118" y="52" fontSize="18">
              THE WORLD
            </text>
            <text x="118" y="72" fontSize="18">
              IS YOURS...
            </text>
          </g>
        </svg>
      </span>
    </span>
  );
}
