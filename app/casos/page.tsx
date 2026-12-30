import { CasosPage } from "@/components/pages/casos-page";
import es from "@/lib/i18n/dictionaries/es";
import { projectCover, projects } from "@/lib/projects";
import { portfolioCredits } from "@/lib/portfolio-credits";
import { participationLinks } from "@/lib/portfolio-directory";
import { createPageMetadata } from "@/lib/seo/page-metadata";
import { SITE_URL } from "@/lib/seo/service-pages";

const socialImage = {
  url: `${SITE_URL}/img/brand/casos-social.jpg`,
  width: 1200,
  height: 630,
  alt: "Portafolio de BryanF Design con los proyectos de Gemevi, Haften y Duraza",
};

export const metadata = createPageMetadata({
  path: "/casos",
  title: "Portafolio web y casos de estudio | BryanF Design",
  description:
    "Explora propuestas de BryanF, la vista pública de Haften y proyectos en los que participé en Partum Design, como Gemevi, Duraza y Koi Arquitectura.",
  image: socialImage,
});

// Las fichas abren el proyecto en el índice. Los casos completos tienen
// anclas distintas donde se lee el problema, la decisión y el resultado.
const highlights = projects.filter((project) => project.featured);
const stories = Object.keys(es.projects.cases).flatMap((slug) =>
  projects.filter((project) => project.slug === slug && !project.featured)
);

const caseStudies = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  url: `${SITE_URL}/casos`,
  name: "Portafolio web y casos de estudio",
  image: socialImage.url,
  inLanguage: "es-MX",
  isPartOf: { "@id": `${SITE_URL}/#website` },
  publisher: { "@id": `${SITE_URL}/#organization` },
  mainEntity: {
    "@type": "ItemList",
    name: "Selección de proyectos y participaciones",
    itemListElement: [
      ...[...highlights, ...stories].map((project) => ({
        name: project.name,
        description: project.participation ? portfolioCredits.es.credit : portfolioCredits.es.preview,
        image: `${SITE_URL}${projectCover(project)}`,
        url: `${SITE_URL}/casos#${project.featured ? "proyecto-" : ""}${project.slug}`,
      })),
      ...participationLinks.map(({ name, url }) => ({ name, url, description: portfolioCredits.es.credit })),
    ].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      ...item,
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
