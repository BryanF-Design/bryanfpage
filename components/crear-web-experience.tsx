"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft } from "lucide-react";

import { SiteHeader } from "@/components/sections/site-header";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { Configurator } from "@/components/sections/configurator";
import { useLanguage } from "@/lib/i18n/context";

const SiteFooter = dynamic(() =>
  import("@/components/sections/site-footer").then((m) => m.SiteFooter)
);
// Widget cliente sin contenido SEO: sin SSR para no cargar el bundle de más.
const LuminaChat = dynamic(
  () => import("@/components/lumina-chat").then((m) => m.LuminaChat),
  { ssr: false }
);


/**
 * Página propia del cotizador. El Configurador vive también en la home
 * (`/#precios`), pero aquí tiene URL, encabezado y metadatos propios: es la
 * página que Lumina recomienda y que se puede compartir para "cotiza y paga".
 *
 * Portada corta con la barra del logotipo y Bryan: el configurador asoma ya
 * en la primera pantalla.
 */
export function CrearWebExperience() {
  const { t } = useLanguage();

  return (
    <>
      <ScrollProgress />
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="sheet-main">
        {/* Portada corta: el configurador empieza en la primera pantalla. */}
        <section aria-labelledby="crear-web-title" className="relative grid items-end gap-x-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="py-6 md:py-12 lg:py-16">
            <Link href="/" className="text-link inline-flex min-h-11 items-center gap-2 text-base font-semibold">
              <ArrowLeft aria-hidden className="h-[1.125rem] w-[1.125rem]" />
              {t.nav.inicio}
            </Link>
            <h1
              id="crear-web-title"
              className="display-title mt-5 max-w-[12ch] text-[clamp(3rem,7vw,6.5rem)] leading-[0.94] text-ink"
            >
              {t.configurator.title}
            </h1>
            <p className="mt-6 max-w-[36rem] text-pretty text-lg leading-snug md:text-xl">{t.configurator.subtitle}</p>
            <ul className="slash-list slash-list--text mt-6">
              {t.hero.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </div>
          <div aria-hidden className="relative h-full min-h-[24rem] overflow-hidden max-md:hidden">
            <span className="slash absolute inset-y-0 left-[30%] w-[46%]" />
            <Image
              src="/img/brand/bryan-cutout.webp"
              alt=""
              width={1122}
              height={1114}
              priority
              sizes="(min-width: 1024px) 34rem, 40vw"
              className="about__photo"
            />
          </div>
        </section>

        <Configurator hideHeading />
      </main>

      <SiteFooter />
      <LuminaChat />
    </>
  );
}
