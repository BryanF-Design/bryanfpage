"use client";

import Image from "next/image";
import { useState } from "react";
import { RefreshCw } from "lucide-react";

import { useLanguage } from "@/lib/i18n/context";
import styles from "@/components/pages/lumina-page.module.css";

const moods = ["normal", "duda", "enfocada", "aburrida", "dormida"] as const;

/** El mismo canal abre la conversación desde servicios, preguntas y portada. */
export function openLuminaChat(message?: string) {
  window.dispatchEvent(new CustomEvent("lumina:open", { detail: { message } }));
}

/** Mantenemos el retrato anterior mientras se descarga el siguiente. */
function Portrait() {
  const { t } = useLanguage();
  const [shown, setShown] = useState(0);
  const [wanted, setWanted] = useState(0);
  const label = t.luminaSection.moods[moods[shown]];
  return (
    <button
      className={styles.portrait}
      type="button"
      aria-label={`${t.luminaSection.hint} · ${label}`}
      title={t.luminaSection.hint}
      onClick={() => setWanted((index) => (index + 1) % moods.length)}
    >
      {moods.map((mood, index) => (
        index === shown || index === wanted ? (
          <Image
            key={mood}
            priority={index === 0}
            src={`/img/lumina/v2/cutout/${mood}.webp`}
            alt=""
            width={1058}
            height={1100}
            sizes="(min-width: 880px) 41vw, (min-width: 580px) 280px, 46vw"
            data-active={index === shown}
            onLoad={() => { if (index === wanted) setShown(index); }}
          />
        ) : null
      ))}
      <span className={styles.index} aria-hidden>0{shown + 1} / 0{moods.length}</span>
      <span className={styles.mood}>
        <span>
          <RefreshCw size={17} aria-hidden />
          <span aria-live="polite">{label}</span>
        </span>
      </span>
    </button>
  );
}

export function LuminaFeature() {
  const { t } = useLanguage();
  return (
    <section id="lumina" aria-labelledby="lumina-title" className={styles.stage}>
      <header className={styles.cover}>
        <h1 id="lumina-title">
          <span>{t.luminaSection.titlePrefix}</span>
          {t.lumina.name}
        </h1>
        <Portrait />
      </header>
      {/* LuminaChat monta aquí la única conversación y recupera el historial de la pestaña. */}
      <div id="lumina-chat-inline" className={styles.conversation}>
        <div className={styles.loading} role="status">{t.lumina.name}…</div>
      </div>
    </section>
  );
}
