"use client";

import dynamic from "next/dynamic";

// Las páginas de servicio son componentes de servidor. Cargamos el chat
// sólo en el navegador, igual que en la portada y las páginas de estudio.
export const BethWidget = dynamic(
  () => import("@/components/beth-chat").then((m) => m.BethChat),
  { ssr: false }
);
