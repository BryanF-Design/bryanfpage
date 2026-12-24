"use client";

import type { ReactNode } from "react";
import Link from "next/link";

import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

/**
 * Entrada de las páginas internas: migas, h1, bajada, acciones y un plano de
 * imagen con el corte de la portada. Sin `visual` queda en una sola columna
 * (páginas de tarea, donde la acción debe verse pronto).
 */
export function PageIntro({
  id,
  crumb,
  title,
  lead,
  visual,
  spanishOnly = false,
  children,
}: {
  /** Ancla que ya circulaba en enlaces compartidos antes del rediseño. */
  id?: string;
  /** Nombre corto de la página en las migas. */
  crumb: string;
  title: string;
  lead: ReactNode;
  visual?: ReactNode;
  /** Páginas que existen solo en español. */
  spanishOnly?: boolean;
  children?: ReactNode;
}) {
  const { t: localizedT } = useLanguage();
  const t = spanishOnly ? DICTIONARIES.es : localizedT;

  return (
    <section id={id} aria-labelledby="page-title" className={cn("intro on-navy", !visual && "intro--plain")}>
      <div className="wrap intro__text">
        <nav aria-label={t.pages.breadcrumb}>
          <ol className="intro__crumbs">
            <li>
              <Link href="/" className="inline-flex min-h-11 items-center underline decoration-transparent decoration-2 underline-offset-4 hover:decoration-lime">
                {t.nav.inicio}
              </Link>
            </li>
            <li aria-current="page" className="text-muted-foreground">
              {crumb}
            </li>
          </ol>
        </nav>
        <h1 id="page-title" className="display t-h1 mt-3 lg:mt-5">
          {title}
        </h1>
        <p className="t-lead mt-5 max-w-[36rem]">{lead}</p>
        {children && <div className="mt-7">{children}</div>}
      </div>
      {visual && (
        <div className="intro__visual">
          <span aria-hidden className="intro__seam" />
          <div className="intro__plane">
            <div>{visual}</div>
          </div>
        </div>
      )}
    </section>
  );
}
