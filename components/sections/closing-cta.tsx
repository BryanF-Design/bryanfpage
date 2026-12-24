"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";

import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { WHATSAPP_URL } from "@/lib/site-nav";
import { cn } from "@/lib/utils";

/**
 * Cierre: el lema a toda página y las dos formas de empezar. Las páginas de
 * servicio traen su propio título, bajada y acciones.
 */
export function ClosingCta({
  spanishOnly = false,
  title,
  lead,
  children,
}: {
  spanishOnly?: boolean;
  title?: string;
  lead?: string;
  /** Acciones propias; sin esto, cotizador y WhatsApp. */
  children?: ReactNode;
} = {}) {
  const { t: localizedT } = useLanguage();
  const t = spanishOnly ? DICTIONARIES.es : localizedT;
  const c = t.closingCta;

  return (
    <section id="contacto" aria-labelledby="closing-title" className="closing on-electric">
      <span aria-hidden className="closing__bar" />
      <div className="wrap relative z-[1]">
        <h2 id="closing-title" className={cn(title ? "display closing__title--long" : "display-hit closing__title")}>
          {title ?? c.title}
        </h2>
        <div className="mt-8 flex flex-col gap-6 lg:mt-10 lg:flex-row lg:items-center lg:gap-12">
          <p className={cn("t-lead", lead ? "max-w-[33rem]" : "max-w-[27rem]")}>{lead ?? c.subtitle}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {children ?? (
              <>
                <Link href="/crear-web" className="btn btn-navy btn-lg">
                  {c.ctaPrimary}
                </Link>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="link text-[1.0625rem]">
                  <FaWhatsapp aria-hidden className="h-5 w-5" />
                  {c.ctaSecondary}
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
