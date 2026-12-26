import type { Metadata } from "next";
import { SubPageShell } from "@/components/pages/sub-page-shell";
import { WHATSAPP_URL } from "@/lib/seo/service-pages";

// Destino de publicaciones anteriores. No anunciar tarifas ni disponibilidad
// de una oferta que ya no figura en el catálogo actual.
const title = "Consulta sobre Todo Digital | BryanF Design";
const description =
  "Pregunta por el servicio mensual Todo Digital o cotiza un proyecto web con BryanF Design.";
export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: true },
  alternates: { canonical: "/suscripcion" },
  openGraph: { title, description, url: "/suscripcion" },
  twitter: { card: "summary", title, description },
};

export default function Suscripcion() {
  const message =
    "Hola, Bryan. Vi la publicación de Todo Digital. ¿Me confirmas si está disponible y qué incluye actualmente?";
  return (
    <SubPageShell>
      <section className="rounded-panel bg-ink px-6 py-16 text-white sm:px-14 sm:py-24">
        <p className="text-sm font-semibold uppercase tracking-widest text-lime">Servicio mensual</p>
        <h1 className="mt-6 font-display text-5xl tracking-tight sm:text-7xl">¿Buscas Todo Digital?</h1>
        <p className="mt-6 max-w-xl text-xl">
          Cuéntame qué necesitas cada mes. Te confirmo la disponibilidad, el alcance y el precio actual
          antes de que tomes una decisión.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-6">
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
      </section>
    </SubPageShell>
  );
}
