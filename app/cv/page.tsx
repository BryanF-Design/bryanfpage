import "./fonts/silkscreen.css";

import { CvGame } from "@/components/cv/cv-game";
import { CV_CONTACT, QUESTS } from "@/lib/cv/data";
import es from "@/lib/cv/i18n/es";
import { createPageMetadata } from "@/lib/seo/page-metadata";
import { SITE_URL } from "@/lib/seo/service-pages";

const URL = `${SITE_URL}/cv`;

export const metadata = createPageMetadata({
  path: "/cv",
  title: es.meta.title,
  description: es.meta.description,
  type: "profile",
});

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": `${URL}#profile`,
  isPartOf: { "@id": `${SITE_URL}/#website` },
  inLanguage: "es-MX",
  url: URL,
  name: es.meta.title,
  mainEntity: {
    "@type": "Person",
    "@id": `${SITE_URL}/conoceme#bryan`,
    name: CV_CONTACT.fullName,
    alternateName: CV_CONTACT.shortName,
    jobTitle: "Líder de Desarrollo Web y Aplicaciones · Tech Architect · Operations Manager",
    description: es.profile.summary,
    image: `${SITE_URL}/img/cv/bryan-photo-full.webp`,
    email: `mailto:${CV_CONTACT.email}`,
    telephone: CV_CONTACT.phone,
    url: CV_CONTACT.website,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Ecatepec de Morelos",
      addressRegion: "Estado de México",
      addressCountry: "MX",
    },
    worksFor: { "@id": `${SITE_URL}/#organization` },
    alumniOf: [
      { "@type": "CollegeOrUniversity", name: "Universidad Tecnológica de México (UNITEC)" },
      { "@type": "CollegeOrUniversity", name: "Tecnológico de Estudios Superiores de Ecatepec" },
    ],
    knowsLanguage: ["es", "en"],
    knowsAbout: [
      "Desarrollo web",
      "React",
      "Next.js",
      "JavaScript",
      "Tailwind CSS",
      "UX/UI",
      "DNS",
      "Hosting",
      "Vercel",
      "n8n",
      "Dirección de equipos",
      "Producción audiovisual",
      "Customer Service",
      "Inteligencia artificial",
      "Claude",
      "ChatGPT",
      "Gemini",
      "Grok",
      "Perplexity",
      "Integración de IA por API",
      "Meta Ads",
      "Google Ads",
      "Google Analytics",
      "Google Tag Manager",
      "Google Search Console",
      "Microsoft Clarity",
      "SEO técnico",
    ],
    hasOccupation: QUESTS.slice(0, 3).map((q) => ({
      "@type": "Occupation",
      name: es.quests.items[q.id as keyof typeof es.quests.items].role,
    })),
    sameAs: [CV_CONTACT.linkedin, CV_CONTACT.github, CV_CONTACT.instagram],
  },
};

export default function CvPage() {
  return (
    <div className="cv-font">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
      <CvGame />
    </div>
  );
}
