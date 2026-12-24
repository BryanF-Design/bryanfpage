import { LegalPage } from "@/components/pages/legal-page";
import { TERMINOS } from "@/lib/legal";
import { createPageMetadata } from "@/lib/seo/page-metadata";

export const metadata = createPageMetadata({ path: TERMINOS.path, title: TERMINOS.metaTitle, description: TERMINOS.description });

export default function TerminosPage() {
  return <LegalPage doc={TERMINOS} />;
}
