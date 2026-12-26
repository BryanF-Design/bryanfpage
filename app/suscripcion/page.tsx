import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Cover, Quote, ServiceEdition } from "@/components/seo/service-edition";
import { createPageMetadata } from "@/lib/seo/page-metadata";
import { WHATSAPP_URL } from "@/lib/seo/service-pages";

// Destino de publicaciones anteriores. No anunciar tarifas ni disponibilidad
// de una oferta que ya no figura en el catálogo actual.
const title = "Consulta sobre Todo Digital | BryanF Design";
const description =
  "Pregunta por el servicio mensual Todo Digital o cotiza un proyecto web con BryanF Design.";
export const metadata: Metadata = {
  ...createPageMetadata({ path: "/suscripcion", title, description }),
  robots: { index: false, follow: true },
};

export default function Suscripcion() {
  const message =
    "Hola, Bryan. Vi la publicación de Todo Digital. ¿Me confirmas si está disponible y qué incluye actualmente?";
  return (
    <ServiceEdition>
      <Cover
        id="suscripcion"
        trail="Servicio mensual"
        title={["¿Buscas", "Todo Digital?"]}
        scale={19}
        visual={
          <Link href="/conoceme" className="ed-portrait ed-bryan">
            <Image src="/img/brand/bryan-cutout.webp" alt="Bryan F." priority
              width={1122} height={1114} sizes="(min-width: 900px) 38vw, 72vw" />
            <span>Conoce a Bryan <ArrowUpRight aria-hidden size={22} /></span>
          </Link>
        }
      >
        <p>Cuéntame qué necesitas cada mes. Te confirmo la disponibilidad, el alcance y el precio actual antes de que tomes una decisión.</p>
        <div className="ed-actions">
          <Quote href={WHATSAPP_URL + "?text=" + encodeURIComponent(message)} service="suscripcion">
            Consultar por WhatsApp
          </Quote>
          <Link className="ed-link" href="/crear-web#configurador">
            Cotizar un proyecto web <ArrowUpRight aria-hidden size={18} />
          </Link>
        </div>
      </Cover>
    </ServiceEdition>
  );
}
