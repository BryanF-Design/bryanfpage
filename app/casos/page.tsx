import { CasosPage } from "@/components/pages/casos-page";
import { createPageMetadata } from "@/lib/seo/page-metadata";

export const metadata = createPageMetadata({
  path: "/casos",
  title: "Casos de estudio de diseño web | BryanF Design",
  description:
    "Explora el buscador de color de Efficient Plasticolors, el portafolio de Koi Arquitectura y otros trabajos. Conoce cómo se resolvió cada proyecto."
});

export default function Page() {
  return <CasosPage />;
}
