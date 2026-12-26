import { CasosPage } from "@/components/pages/casos-page";
import es from "@/lib/i18n/dictionaries/es";
import { projects } from "@/lib/projects";
import { createPageMetadata } from "@/lib/seo/page-metadata";
import { SITE_URL } from "@/lib/seo/service-pages";

export const metadata = createPageMetadata({
  path: "/casos",
  title: "Casos de estudio de diseño web | BryanF Design",
  description:
    "Explora el buscador de color de Efficient Plasticolors, el portafolio de Koi Arquitectura y otros trabajos. Conoce cómo se resolvió cada proyecto.",
});

// Sólo los proyectos con un caso de estudio y un ancla propia en el HTML.
const caseStudies = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  url: `${SITE_URL}/casos`,
  name: es.projects.casesTitle,
  inLanguage: "es-MX",
  isPartOf: { "@id": `${SITE_URL}/#website` },
  publisher: { "@id": `${SITE_URL}/#organization` },
  mainEntity: {
    "@type": "ItemList",
    itemListElement: Object.keys(es.projects.cases).map((slug, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: projects.find((project) => project.slug === slug)?.name,
      url: `${SITE_URL}/casos#${slug}`,
    })),
  },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(caseStudies).replace(/</g, "\\u003c") }}
      />
      <CasosPage />
    </>
  );
}
