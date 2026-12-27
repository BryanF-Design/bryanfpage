import { BethPage } from "@/components/pages/beth-page";
import { CANONICAL_SITE_URL as site } from "@/lib/site-url";
import { createPageMetadata } from "@/lib/seo/page-metadata";

export const metadata = createPageMetadata({
  path: "/beth",
  title: "Beth, la asesora IA de BryanF Design",
  description:
    "Pregúntale a Beth por precios, tiempos o lo que necesita tu web. Te contesta al momento, te enseña proyectos reales y te deja la cotización lista."
});

export default function Page() {
  const about = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": site + "/beth#webpage",
    url: site + "/beth",
    name: "Beth, asesora virtual de BryanF Design",
    description: "Compara precios y plazos de diseño web y prepara una cotización ajustada a tu presupuesto.",
    inLanguage: "es-MX",
    isPartOf: { "@id": site + "/#website" },
    publisher: { "@id": site + "/#organization" },
    mainEntity: {
      "@type": "Service",
      name: "Asesoría y cotización de diseño web con Beth",
      serviceType: "Asesoría de diseño y desarrollo web",
      provider: { "@id": site + "/#organization" },
      url: site + "/beth",
      image: site + "/img/beth/v2/cutout/normal.webp",
    },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about) }} />
    <BethPage />
  </>;
}
