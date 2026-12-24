import type { Metadata } from "next";

import { GraciasPage, type PaymentState } from "@/components/pages/gracias-page";
import { createPageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = {
  ...createPageMetadata({
    path: "/gracias",
    title: "¡Gracias por tu compra! – BryanF Design",
    description: "Gracias por contratar BryanF Design. Completa tu briefing para arrancar tu proyecto web.",
  }),
  robots: { index: false, follow: false },
};

type Params = Record<string, string | string[] | undefined>;

/** Cómo terminó el pago, según los parámetros con los que regresa la pasarela. */
function paymentState(params: Params): PaymentState {
  const status = String(params.status ?? "");
  if (status === "cancel" || status === "failure") return "failed";
  if (status === "pending") return "pending";
  if (status === "success" || params.collection_status === "approved") return "paid";
  // Sin parámetros: es el enlace del briefing que llega por correo.
  return "unknown";
}

export default function Page({ searchParams }: { searchParams: Params }) {
  return <GraciasPage state={paymentState(searchParams)} />;
}
