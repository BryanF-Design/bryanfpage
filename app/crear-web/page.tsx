import { CrearWebExperience } from "@/components/crear-web-experience";
import { createPageMetadata } from "@/lib/seo/page-metadata";
import { fullPrice, landingPrice } from "@/lib/seo/pricing";

export const metadata = createPageMetadata({
  path: "/crear-web",
  title: "Cotiza y paga tu web en línea | BryanF Design",
  description:
    `Elige una landing desde ${landingPrice} MXN o un sitio completo desde ${fullPrice} MXN. Agrega funciones, revisa el total y comparte tu cotización por WhatsApp.`,
});

export default function CrearWebPage() {
  return <CrearWebExperience />;
}
