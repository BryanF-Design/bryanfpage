import type { ReactNode } from "react";

import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";

/** Armazón de las páginas internas: encabezado, contenido y pie. */
export function SubPageShell({ children, jsonLd }: { children: ReactNode; jsonLd?: Record<string, unknown>[] }) {
  return (
    <>
      {jsonLd?.map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      ))}
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
