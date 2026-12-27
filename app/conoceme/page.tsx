import { ConocemePage } from "@/components/pages/conoceme-page";
import { CARD } from "@/lib/contact-card";
import { createPageMetadata } from "@/lib/seo/page-metadata";
import { SITE_URL } from "@/lib/seo/service-pages";

export const metadata = createPageMetadata({
  path: "/conoceme",
  type: "profile",
  title: "Conoce a Bryan, fundador de BryanF Design",
  description:
    "Soy Bryan, diseñador y desarrollador web en la CDMX. Te cuento cómo trabajo, qué me mueve y con qué tecnologías hago cada sitio.",
});

const profile = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: `${SITE_URL}/conoceme`,
  isPartOf: { "@id": `${SITE_URL}/#website` },
  inLanguage: "es-MX",
  mainEntity: {
    "@type": "Person",
    "@id": `${SITE_URL}/conoceme#bryan`,
    name: CARD.fullName,
    alternateName: "Bryan López",
    url: `${SITE_URL}/conoceme`,
    jobTitle: CARD.role,
    image: `${SITE_URL}${CARD.photo.src}`,
    worksFor: { "@id": `${SITE_URL}/#organization` },
    sameAs: [CARD.social.linkedin],
  },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, "\\u003c") }}
      />
      <ConocemePage />
    </>
  );
}
