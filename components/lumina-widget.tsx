"use client";

import dynamic from "next/dynamic";

// Las páginas de servicio son componentes de servidor. Cargamos el chat
// sólo en el navegador, igual que en la portada y las páginas de estudio.
export const LuminaWidget = dynamic(
  () => import("@/components/lumina-chat").then((m) => m.LuminaChat),
  { ssr: false }
);
