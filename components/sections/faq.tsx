"use client";

import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";

import { openLuminaChat } from "@/components/sections/lumina-feature";
import { MotionAccordion } from "@/components/ui/motion-accordion";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/context";

const WHATSAPP = "https://wa.me/525663012505";

/**
 * Preguntas frecuentes: el titular y las dos salidas (WhatsApp o Lumina) a la
 * izquierda, fijos mientras se leen las respuestas; el acordeón a la derecha.
 * Sin numerar: no hay que leerlas en orden.
 */
export function Faq({
  only,
  items: given,
  moreHref,
}: {
  chapter?: number;
  /** Índices (del diccionario) de las preguntas a mostrar; sin esto, todas. */
  only?: readonly number[];
  /** Preguntas propias (el inicio usa las 4 cortas de v2). */
  items?: readonly { title: string; content: string }[];
  /** Enlace a la lista completa (el inicio muestra solo las clave). */
  moreHref?: string;
} = {}) {
  const { t } = useLanguage();
  const source = given ?? (only ? only.map((i) => t.faq.items[i]).filter(Boolean) : t.faq.items);
  const items = source.map((item, index) => ({ id: String(index + 1), ...item }));

  return (
    <section id="faq" aria-labelledby="faq-title" className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col items-start lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
        <h2 id="faq-title" className="display-title max-w-[12ch] text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[0.98]">
          {t.faq.title}
        </h2>
        <p className="mt-6 max-w-[26rem] text-pretty text-lg leading-snug max-lg:hidden">{t.faq.notFound}</p>
        <div className="mt-6 flex flex-wrap gap-3 max-lg:hidden">
          <Contact />
        </div>
      </div>

      <div>
        <MotionAccordion items={items} defaultOpen="1" />
        {moreHref && (
          <Link href={moreHref} className="text-link mt-5 inline-flex min-h-11 items-center gap-2 text-lg font-semibold">
            {t.home.faqMore}
            <ArrowRight aria-hidden className="h-5 w-5" />
          </Link>
        )}
        {/* En teléfono las salidas van después de las respuestas. */}
        <div className="mt-8 lg:hidden">
          <p className="max-w-[30rem] text-pretty text-lg leading-snug">{t.faq.notFound}</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Contact />
          </div>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const { t } = useLanguage();
  return (
    <>
      <Button asChild size="lg" variant="ink">
        <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
          <FaWhatsapp aria-hidden className="h-5 w-5 text-lime" />
          {t.faq.sendWhatsapp}
        </a>
      </Button>
      <Button size="lg" variant="outline" onClick={() => openLuminaChat()}>
        <MessageCircle aria-hidden className="h-5 w-5" />
        {t.lumina.open}
      </Button>
    </>
  );
}
