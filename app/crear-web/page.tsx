import { CrearWebExperience } from "@/components/crear-web-experience";
import { createPageMetadata } from "@/lib/seo/page-metadata";

export const metadata = createPageMetadata({
  path: "/crear-web",
  title: "Cotiza y paga tu web en línea | BryanF Design",
  description:
    "Arma tu página web, suma los módulos que necesites y paga en línea con tarjeta, Mercado Pago o transferencia. Precios claros, desde $3,500 MXN.",
});

export default function CrearWebPage() {
  return <CrearWebExperience />;
}
