"use client";

import { ArrowUpRight, Plus } from "lucide-react";

import { openLuminaChat } from "@/components/sections/lumina-feature";
import { useLanguage } from "@/lib/i18n/context";
import { SITE_URL } from "@/lib/seo/service-pages";
import styles from "./studio-faq.module.css";

// Entrega, precio, requisitos y accesos tienen una versión breve en v2.
// Los siete diccionarios conservan el mismo orden en la lista de contacto.
const coveredByShortAnswers = new Set([0, 3, 4, 5]);

export function StudioFaq() {
  const { t, locale } = useLanguage();
  const questions = [
    ...t.v2.faq.items,
    ...t.faq.items
      .filter((_, index) => !coveredByShortAnswers.has(index))
      .map(({ title, content }) => ({ q: title, a: content })),
  ];
  const url = `${SITE_URL}/contacto`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    url,
    inLanguage: locale === "es" ? "es-MX" : locale,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#organization` },
    mainEntity: questions.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <section id="faq" className={styles.paper} aria-labelledby="faq-title">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <div className={styles.grid} data-fx="up">
        <div className={styles.heading}>
          <h2 id="faq-title">{t.v2.faq.title}</h2>
          <div className={styles.actions}>
            <button type="button" onClick={() => openLuminaChat()}>
              {t.v2.lumina.cta}
              <ArrowUpRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className={styles.questions}>
          {questions.map(({ q, a }) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={21} aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
