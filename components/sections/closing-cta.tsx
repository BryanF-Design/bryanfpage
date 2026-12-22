"use client";

import Image from "next/image";
import Link from "next/link";
import { FaWhatsapp } from "@/components/ui/wa-icon";

import { Button } from "@/components/ui/button";
import { TrackedWhatsAppLink } from "@/components/analytics/tracked-whatsapp-link";
import { useLanguage } from "@/lib/i18n/context";
import { useHomeHref } from "@/lib/use-home-href";
import { mobileShot } from "@/lib/projects";
import { cn } from "@/lib/utils";

const WHATSAPP = "https://wa.me/525663012505";

/** Tres sitios reales, distintos de los del hero y de los casos. */
const SHOTS = ["homeflowoficial-com", "nkmohcafe-com", "epiko-vercel-app"];

/**
 * El cierre: panel lima con una sola pregunta, el precio de partida y las dos
 * formas de empezar. A la derecha, tres sitios entregados que se asoman por el
 * canto; bajan en escalera con la misma diagonal de la marca.
 */
export function ClosingCta() {
  const { t } = useLanguage();
  const configureHref = useHomeHref("configurador");
  const h = t.v2.hero;
  const landing = t.v2.pricing.plans.landing;

  return (
    <section aria-labelledby="closing-title" className="panel panel-lime grid overflow-hidden md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="flex flex-col items-start p-6 pb-10 sm:p-9 md:py-16 lg:p-14 lg:py-24">
        <h2
          id="closing-title"
          className={cn(
            "display-xl break-words",
            t.closingCta.title.length > 52 ? "text-[clamp(2.6rem,5.4vw,5rem)]" : "text-[clamp(3.25rem,8vw,7.5rem)]"
          )}
        >
          {t.closingCta.title}
        </h2>
        <p className="mt-6 text-pretty text-lg leading-snug md:text-[1.375rem]">
          <span className="font-bold">
            {landing.name}: {h.priceTop.toLowerCase()} {h.priceValue} MXN.
          </span>{" "}
          {landing.bullets[2]}.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
          <Button asChild size="lg" variant="ink" className="h-[3.75rem] px-8 text-[1.0625rem]">
            <TrackedWhatsAppLink
              href={`${WHATSAPP}?text=${encodeURIComponent("Hola, quiero mi página desde $2,000.")}`}
              service="cierre_quiero_mi_pagina"
            >
              <FaWhatsapp aria-hidden className="h-5 w-5 text-lime" />
              {t.v2.closing.cta}
            </TrackedWhatsAppLink>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-[3.75rem] px-7 text-[1.0625rem]">
            <Link href={configureHref} data-track-cta="cierre_configurador">
              {h.ctaConfigure}
            </Link>
          </Button>
        </div>
      </div>
      <div aria-hidden className="closing__shots">
        {SHOTS.map((slug) => (
          <span key={slug}>
            <Image src={mobileShot(slug)} alt="" width={390} height={845} sizes="(min-width: 768px) 15vw, 30vw" />
          </span>
        ))}
      </div>
    </section>
  );
}
