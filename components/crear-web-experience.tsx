"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowLeft, MessageCircle } from "lucide-react";

import { SiteHeader } from "@/components/sections/site-header";
import { SiteFooter } from "@/components/sections/site-footer";
import { LuminaWidget } from "@/components/lumina-widget";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { EntryServices } from "@/components/sections/entry-services";
import { Configurator } from "@/components/sections/configurator";
import { openLuminaChat } from "@/components/sections/lumina-feature";
import { useLanguage } from "@/lib/i18n/context";
import { studioCopy } from "@/lib/i18n/studio";
import styles from "@/components/sections/configurator.module.css";

export function CrearWebExperience() {
  const { t, locale } = useLanguage();
  const { title, subtitle, eyebrow } = t.configurator;
  // Cada idioma conserva su título completo, con el salto en la conjunción.
  const split = title.indexOf({
    es: " y ", en: " and ", pt: " e ", fr: " et ", de: " und ", ja: "オンライン", zh: "并",
  }[locale]);
  return (
    <>
      <ScrollProgress />
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className={styles.page}>
        <section data-quote-hero aria-labelledby="crear-web-title" className={styles.hero}>
          <div className={styles.inner}>
            <div className={styles.copy}>
              <nav className={styles.kicker} aria-label={t.pages.breadcrumb}>
                <Link href="/"><ArrowLeft aria-hidden size={16} />{t.nav.inicio}</Link>
                <span aria-current="page">{eyebrow}</span>
              </nav>
              <h1 id="crear-web-title" className={styles.headline}>
                {split > 0 ? (
                  <>{title.slice(0, split)} <span>{title.slice(split).trim()}</span></>
                ) : title}
              </h1>
              <p className={styles.subtitle}>{subtitle}</p>
              <div className={styles.actions}>
                <a href="#configurador">
                  {studioCopy[locale].quote}
                  <ArrowDown aria-hidden size={20} />
                </a>
                <a href="#servicios-entrada">{t.entryServices.eyebrow}<ArrowDown aria-hidden size={16} /></a>
              </div>
            </div>
            <div className={styles.portrait}>
              <Image
                src="/img/lumina/v2/cutout/normal.webp"
                alt=""
                width={1058}
                height={1100}
                priority
                sizes="(min-width: 800px) 40vw, 80vw"
                className={styles.lumina}
              />
              <div className={styles.ask}>
                <button type="button" onClick={() => openLuminaChat()}>
                  <MessageCircle aria-hidden size={18} />
                  {t.v2.lumina.cta}
                </button>
              </div>
            </div>
          </div>
        </section>
        <div className={styles.inner}>
          <Configurator />
          <EntryServices />
        </div>
      </main>

      <SiteFooter />
      <LuminaWidget />
    </>
  );
}
