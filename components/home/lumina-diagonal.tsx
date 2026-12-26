"use client";

import Link from "next/link";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { openLuminaChat } from "@/components/sections/lumina-feature";
import { useLanguage } from "@/lib/i18n/context";

export function LuminaDiagonal() {
  const { t } = useLanguage();
  const lumina = t.v2.lumina;
  return (
    <section id="lumina" aria-labelledby="lumina-title" className="studio-lumina">
      <div className="studio-portrait" aria-hidden data-fx="up">
        <img src="/img/brand/orbita.webp" alt="" width="1000" height="800" loading="lazy" />
        <img src="/img/lumina/v2/cutout/normal.webp" alt="" width="1058" height="1100" loading="lazy" />
      </div>
      <div data-fx="up">
        <span className="bf-over">{t.home.luminaEyebrow}</span>
        <h2 id="lumina-title">{lumina.title}</h2>
        <p>{lumina.line}</p>
        <div className="studio-prompts">
          {lumina.chips.map((chip) => (
            <button key={chip} onClick={() => openLuminaChat(chip)}>
              {chip}<ArrowUpRight size={16} aria-hidden />
            </button>
          ))}
        </div>
        <div className="bf-ctas">
          <button className="bf-btn" onClick={() => openLuminaChat()}>
            <MessageCircle size={19} aria-hidden />{lumina.cta}
          </button>
          <Link prefetch={false} href="/lumina" className="bf-text">{t.home.luminaCta}</Link>
        </div>
      </div>
    </section>
  );
}
