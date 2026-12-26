import type { Metadata } from "next";
import { PageIntro } from "@/components/pages/page-intro";
import { SubPageShell } from "@/components/pages/sub-page-shell";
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
    <SubPageShell>
      <PageIntro
        title="¿Buscas Todo Digital?"
        accent="Todo Digital?"
        eyebrow="Servicio mensual"
        subtitle="Cuéntame qué necesitas cada mes. Te confirmo la disponibilidad, el alcance y el precio actual antes de que tomes una decisión."
        aside={
          <div className="flex flex-col items-start gap-6">
            <a
              href={WHATSAPP_URL + "?text=" + encodeURIComponent(message)}
              className="rounded-full bg-lime px-6 py-4 font-semibold text-ink"
            >
              Consultar por WhatsApp
            </a>
            <a href="/crear-web#configurador" className="font-semibold underline underline-offset-4">
              Cotizar un proyecto web
            </a>
          </div>
        }
      />
    </SubPageShell>
  );
}
