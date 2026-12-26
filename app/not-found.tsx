import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "Página no encontrada",
  description: "Esta página no existe. Te regresamos al inicio de BryanF Design.",
  robots: { index: false, follow: true },
  // Una URL inexistente no es una copia de la portada.
  alternates: null,
  openGraph: null,
  twitter: null,
};

export default function NotFound() {
  return <NotFoundContent />;
}
