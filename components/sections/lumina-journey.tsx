"use client";

import Link from "next/link";
import { StoryArrow } from "@/components/ui/story-arrow";
import { Plus, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { quoteHref } from "@/lib/lumina-actions";
import styles from "@/components/pages/lumina-page.module.css";

// Mismo orden que quotePresets en los diccionarios.
const presets = [
  { plan: "full", modules: [] },
  { plan: "full", modules: ["ecommerce", "payments"] },
  { plan: "maintenance", modules: [] },
];

const privacy = {
  es: "El historial se guarda en esta pestaña. Algunas consultas se procesan con IA. Evita compartir datos sensibles.",
  en: "History is kept in this tab. Some questions are processed by AI. Avoid sharing sensitive information.",
  pt: "O histórico fica nesta aba. Algumas perguntas são processadas por IA. Evite compartilhar dados sensíveis.",
  fr: "L’historique reste dans cet onglet. Certaines questions sont traitées par IA. Évitez les données sensibles.",
  de: "Der Verlauf wird in diesem Tab gespeichert. Manche Fragen verarbeitet eine KI. Teile keine sensiblen Daten.",
  ja: "履歴はこのタブに保存されます。一部の質問はAIが処理します。機密情報の入力はお控えください。",
  zh: "历史记录保存在此标签页中。部分问题由 AI 处理，请勿分享敏感信息。",
};

export function LuminaJourney() {
  const { t, locale } = useLanguage();
  return (
    <div id="lumina-journey" className={styles.details}>
      <details>
        <summary>
          {t.luminaJourney.eyebrow}
          <Plus aria-hidden size={20} />
        </summary>
        <ol>
          {t.luminaJourney.steps.map(({ title, desc }) => (
            <li key={title}><strong>{title}</strong> {desc}</li>
          ))}
        </ol>
        <p className={styles.privacy}><ShieldCheck size={20} aria-hidden />{privacy[locale]}</p>
      </details>
      <details>
        <summary>
          {t.luminaSection.presetsTitle}
          <Plus aria-hidden size={20} />
        </summary>
        {presets.map((quote, i) => (
          <Link key={i} prefetch={false} href={quoteHref({ ...quote, sections: 0 })}>
            {t.luminaSection.quotePresets[i]}
            <StoryArrow />
          </Link>
        ))}
      </details>
    </div>
  );
}
