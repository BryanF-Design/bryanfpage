import { ContactoPage } from "@/components/pages/contacto-page";
import { createPageMetadata } from "@/lib/seo/page-metadata";

export const metadata = createPageMetadata({
  path: "/contacto",
  title: "Contacto y preguntas frecuentes | BryanF Design",
  description:
    "Escríbeme por WhatsApp o correo. Consulta horarios, entregas y pagos. Podemos trabajar en línea o coordinar una visita a tu negocio.",
});

export default function Page() {
  return <ContactoPage />;
}
