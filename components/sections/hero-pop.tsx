"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/context";
import { heroLoader } from "@/lib/image-loaders";
import { desktopShot, projects } from "@/lib/projects";
import { TrackedWhatsAppLink } from "@/components/analytics/tracked-whatsapp-link";

const WHATSAPP_HREF = `https://wa.me/525663012505?text=${encodeURIComponent("Hola, quiero mi página desde $2,000.")}`;

/** El proyecto que presenta el hero: el mismo destacado del portafolio. */
const FEATURED = projects.find((p) => p.slug === "mixteca-web-vercel-app") ?? projects[0];

/**
 * Ancho aproximado de una palabra en `em` con `.display-xl`. Sirve para que la
 * palabra gigante quepa en su columna en cualquier idioma (`.fit-word`).
 */
function wordEm(word: string) {
  let em = 0;
  for (const ch of word) {
    if (/[\u3000-\u9fff\uff00-\uffef]/.test(ch)) em += 1;
    else if (/[.,;:!'’Iil]/.test(ch)) em += 0.3;
    else if (/[MWmw]/.test(ch)) em += 0.8;
    else if (/[0-9$]/.test(ch)) em += 0.62;
    else if (/[A-Z]/.test(ch)) em += 0.7;
    else em += 0.47;
  }
  return Math.max(em, 1);
}

/**
 * Hero. La barra lima del logotipo, a escala de la página, separa lo que Bryan
 * dice (titular, precio y acciones) de lo que ya hizo (Mixteca), y Bryan está
 * parado justo en ella: él es las dos partes.
 *  - Teléfono: titular → propuesta → acciones; el retrato y el proyecto van
 *    después, así el botón queda en la primera pantalla.
 *  - Desde md: dos columnas; el arte sangra por arriba, detrás de la cabecera.
 * La única animación es la barra, que se traza al cargar. Nada más espera.
 */
export function HeroPop() {
  const { t } = useLanguage();
  const h = t.v2.hero;
  const facts = h.micro;

  return (
    <section id="home" aria-labelledby="hero-title" className="hero">
      <div className="hero__copy">
        <h1 id="hero-title" className="text-ink [container-type:inline-size]">
          {/* El H1 que lee Google: "Páginas web que venden. Desde $2,000 MXN." */}
          {h.titleA && (
            <span className="display-italic block text-[clamp(2.1rem,9.4cqi,4.5rem)] leading-[1.05]">{h.titleA} </span>
          )}
          <span
            className="display-xl fit-word -ml-[0.03em] block pb-[0.08em] leading-[0.86] [--fit-max:12.5rem]"
            style={{ "--fit-own": wordEm(`${h.titleWord}.`).toFixed(2) } as CSSProperties}
          >
            {h.titleWord}.
          </span>
          <span className="sr-only">
            {" "}
            {h.priceTop} {h.priceValue} MXN.
          </span>
        </h1>

        <p className="mt-5 max-w-[30rem] text-pretty text-lg leading-snug text-ink md:mt-7 md:text-[1.375rem]">
          <span className="font-semibold">{t.v2.home.heroLead}</span> {h.subtitle2}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center md:mt-8">
          <Button asChild size="lg" className="h-[3.75rem] px-8 text-[1.0625rem]">
            <TrackedWhatsAppLink href={WHATSAPP_HREF} service="hero_quiero_mi_pagina">
              <FaWhatsapp aria-hidden className="h-5 w-5" />
              {h.ctaWhatsapp}
            </TrackedWhatsAppLink>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-[3.75rem] px-7 text-[1.0625rem]">
            <Link href="#configurador" data-track-cta="hero_configurador">
              {h.ctaConfigure}
            </Link>
          </Button>
        </div>

        <p className="mt-5 flex flex-wrap items-baseline gap-x-2 text-ink">
          <span className="text-base">{h.priceTop}</span>
          <span className="figure text-[1.75rem]">{h.priceValue}</span>
          <span className="text-base">MXN</span>
          <Link
            href="#precios"
            data-track-cta="hero_ver_precios"
            className="text-link ml-3 inline-flex items-center gap-1.5 py-2.5 text-base font-semibold"
          >
            {h.ctaPrices}
            <ArrowDown aria-hidden className="h-4 w-4" />
          </Link>
        </p>
      </div>

      <div className="hero__art">
        <div className="hero__figure">
          <span aria-hidden className="hero__slash slash" />
          <Image
            src="/img/brand/bryan-hero.webp"
            alt={h.photoAlt}
            width={704}
            height={1184}
            priority
            sizes="(min-width: 1024px) 30rem, (min-width: 768px) 22rem, 60vw"
            className="hero__portrait"
          />
        </div>
        {/* Proyecto destacado: dos enlaces explícitos, los dos de Mixteca. */}
        <div className="hero__work">
          <Image
            src={desktopShot(FEATURED.slug)}
            alt={`Captura del sitio de ${FEATURED.name}`}
            width={1440}
            height={1000}
            loader={heroLoader}
            sizes="(min-width: 1024px) 24rem, 60vw"
            className="aspect-[16/10] w-full rounded-[6px] object-cover object-top"
          />
          <div className="px-1 pb-0.5 pt-2.5">
            <p className="text-[0.9375rem] leading-tight text-ink/75">{t.hero.featured}</p>
            <p className="text-lg font-bold leading-tight text-ink">{FEATURED.name}</p>
            <p className="mt-1 flex flex-wrap gap-x-5">
              <a
                href={FEATURED.url}
                target="_blank"
                rel="noopener noreferrer"
                data-track-cta="hero_destacado_sitio"
                className="text-link inline-flex min-h-11 items-center gap-1 text-[0.9375rem] font-semibold text-ink"
              >
                {t.projects.visitSite}
                <span className="sr-only"> {FEATURED.name}</span>
                <ArrowUpRight aria-hidden className="h-4 w-4" />
              </a>
              <Link
                href={`/casos#${FEATURED.slug}`}
                data-track-cta="hero_destacado_caso"
                className="text-link inline-flex min-h-11 items-center gap-1 text-[0.9375rem] font-semibold text-ink"
              >
                {t.v2.cases.viewCase}
                <span className="sr-only"> {FEATURED.name}</span>
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Datos del estudio (lib/catalog → STUDIO_FACTS), separados por la barra. */}
      <ul className="hero__facts">
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
        <li>
          <Link href="/contacto#presencia" className="text-link inline-flex min-h-11 items-center gap-1.5">
            {t.home.presence}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </li>
      </ul>
    </section>
  );
}
