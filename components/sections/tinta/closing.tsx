"use client";

import Link from "next/link";

import { BtnArrow, Mark } from "@/components/sections/tinta/parts";
import { useLanguage } from "@/lib/i18n/context";

const WHATSAPP = "https://wa.me/525663012505";

/** Preguntas clave del inicio; la lista completa está en /contacto. */
export function TintaFaq({ only }: { only: readonly number[] }) {
  const { t } = useLanguage();
  const items = only.map((i) => t.faq.items[i]).filter(Boolean);

  return (
    <section id="faq" aria-label={t.faq.title} className="tn-s tn-spine tn-faq">
      <div className="tn-g">
        <div className="tn-hd">
          <Mark jp="質問" label={t.faq.eyebrow} />
          <h2 className="tn-h2">{t.faq.title}</h2>
        </div>
        <div className="tn-q">
          {items.map((item, index) => (
            <details key={only[index]} open={index === 0}>
              <summary>{item.title}</summary>
              <p>{item.content}</p>
            </details>
          ))}
          <div className="tn-act">
            <Link href="/contacto#faq" className="tn-lnk">
              {t.home.faqMore}
            </Link>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="tn-lnk">
              {t.faq.sendWhatsapp}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Cierre: el cuarto de círculo lima frente a la tinta que ya es el pie. */
export function TintaClosing() {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="closing-title" className="tn-end">
      <div className="tn-end-in">
        <h2 id="closing-title" className="tn-h2" data-long={t.closingCta.title.length > 22 || undefined}>
          {t.closingCta.title}
        </h2>
        <p>{t.closingCta.subtitle}</p>
        <div className="tn-act">
          <Link href="#precios" className="tn-btn">
            {t.closingCta.ctaPrimary}
            <BtnArrow />
          </Link>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="tn-lnk">
            {t.closingCta.ctaSecondary}
          </a>
        </div>
      </div>
    </section>
  );
}
