import type { Metadata } from "next";

// rota de teste visual: fora do índice do Google
export const metadata: Metadata = {
  title: "Teste do header transparente",
  robots: { index: false, follow: false },
};

export default function TestHeaderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
