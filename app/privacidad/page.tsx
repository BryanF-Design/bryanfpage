import { LegalPage } from "@/components/pages/legal-page";
import { PRIVACIDAD } from "@/lib/legal";
import { createPageMetadata } from "@/lib/seo/page-metadata";

export const metadata = createPageMetadata({ path: PRIVACIDAD.path, title: PRIVACIDAD.metaTitle, description: PRIVACIDAD.description });

export default function PrivacidadPage() {
  return <LegalPage doc={PRIVACIDAD} />;
}
