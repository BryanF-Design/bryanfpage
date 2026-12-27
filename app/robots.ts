import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/service-pages";

export default function robots(): MetadataRoute.Robots {
  // Mismo acceso al contenido público para buscadores y agentes de consulta.
  // Las páginas con noindex deben poder rastrearse para que el robot lo lea.
  return {
    rules: {
      userAgent: ["*", "Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User"],
      allow: "/",
      disallow: ["/api/", "/tarjeta/google-wallet", "/tarjeta/contacto.vcf"],
    },
    sitemap: SITE_URL + "/sitemap.xml",
    host: SITE_URL,
  };
}
