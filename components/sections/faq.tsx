"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { QaList } from "@/components/ui/qa-list";
import { useLanguage } from "@/lib/i18n/context";
import { openLuminaChat } from "@/lib/open-lumina";
import { WHATSAPP_URL } from "@/lib/site-nav";

export function Faq({
  only,
  moreHref,
}: {
  /** Índices (del diccionario) de las preguntas a mostrar; sin esto, todas. */
  only?: readonly number[];
  /** Enlace a la lista completa (el inicio muestra solo las clave). */
  moreHref?: string;
} = {}) {
  const { t } = useLanguage();
  const items = only ? only.map((i) => t.faq.items[i]).filter(Boolean) : t.faq.items;

  return (
    <section id="faq" aria-labelledby="faq-title" className="band on-paper">
      <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id="faq-title" className="display t-h2 max-w-[13ch]">
            {t.faq.title}
          </h2>
          <p className="t-lead mt-4 max-w-[28rem] text-muted-foreground">{t.faq.subtitle}</p>
        </div>
        <div className="lg:col-span-7">
          <QaList items={items} />
          <div className="mt-8 flex flex-col items-start gap-x-8 gap-y-2 sm:flex-row sm:flex-wrap sm:items-center">
            {moreHref && (
              <Link href={moreHref} className="link">
                {t.home.faqMore}
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            )}
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="link">
              <FaWhatsapp aria-hidden className="h-[1.125rem] w-[1.125rem]" />
              {t.faq.sendWhatsapp}
            </a>
            <button type="button" onClick={() => openLuminaChat()} className="link">
              {t.duo.luminaCta}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
