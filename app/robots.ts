import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/service-pages";

export default function robots(): MetadataRoute.Robots {
  // Mismo acceso al contenido público para buscadores y agentes de consulta.
  // Las páginas con noindex deben poder rastrearse para que el robot lo lea.
  return {
    rules: {
      userAgent: ["*", "Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User"],
      allow: "/",
      // Cloudflare sustituye los enlaces de correo en el HTML. La ruta sin
      // fragmento devuelve 404. El script de /cdn-cgi/scripts/ debe poder leerse.
      disallow: ["/api/", "/tarjeta/google-wallet", "/tarjeta/contacto.vcf", "/cdn-cgi/l/email-protection"],
    },
    sitemap: SITE_URL + "/sitemap.xml",
    host: SITE_URL,
  };
}
