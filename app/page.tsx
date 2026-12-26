import { StudioIntro } from "@/components/intro/studio-intro";
import { Estudio } from "@/components/home/estudio";
import { LuminaWidget } from "@/components/lumina-widget";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { SiteHeader } from "@/components/sections/site-header";
import { SiteFooter } from "@/components/sections/site-footer";
import { LegacyHashRedirect } from "@/components/legacy-hash-redirect";
import { BRAND_NAME, STUDIO_THUMBNAIL } from "@/lib/seo/page-metadata";
import { CANONICAL_SITE_URL } from "@/lib/site-url";
import "./estudio.css";

const home = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": CANONICAL_SITE_URL + "/#webpage",
  url: CANONICAL_SITE_URL + "/",
  name: BRAND_NAME,
  inLanguage: "es-MX",
  isPartOf: { "@id": CANONICAL_SITE_URL + "/#website" },
  about: { "@id": CANONICAL_SITE_URL + "/#organization" },
  primaryImageOfPage: STUDIO_THUMBNAIL,
  thumbnailUrl: STUDIO_THUMBNAIL.url,
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(home) }} />
      <StudioIntro />
      <ScrollProgress />
      <SiteHeader />
      <Estudio />
      <SiteFooter />
      <LuminaWidget />
      <LegacyHashRedirect />
    </>
  );
}
