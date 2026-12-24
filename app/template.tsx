"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { isReducedMotionRequested } from "@/lib/motion-preference";

// La transición solo corre en navegaciones dentro del sitio. Con la bandera
// a nivel de módulo, el HTML del servidor y la hidratación pintan lo mismo.
let hydrated = false;

/**
 * Next vuelve a montar este template en cada cambio de página: un plano
 * marino con el corte del logo barre de izquierda a derecha y descubre la
 * página nueva. Es fijo, no recibe clics y dura 0.42 s.
 */
export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const show =
    hydrated && typeof window !== "undefined" && !pathname.startsWith("/cv") && !isReducedMotionRequested();

  useEffect(() => {
    hydrated = true;
  }, []);

  return (
    <>
      {show && <div aria-hidden className="page-cut" />}
      {children}
    </>
  );
}
