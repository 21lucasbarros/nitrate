import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // páginas da conta e de senha: não têm conteúdo para a busca
      disallow: ["/configuracoes", "/importar", "/amigos", "/calendario", "/esqueci-senha", "/redefinir-senha", "/confirmar-email", "/admin", "/comecar", "/convite"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
