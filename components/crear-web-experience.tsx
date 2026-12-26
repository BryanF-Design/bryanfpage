"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowDown, ArrowLeft } from "lucide-react";

import { SiteHeader } from "@/components/sections/site-header";
import { LuminaWidget } from "@/components/lumina-widget";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { EntryServices } from "@/components/sections/entry-services";
import { Configurator } from "@/components/sections/configurator";
import { useLanguage } from "@/lib/i18n/context";
import { studioCopy } from "@/lib/i18n/studio";
import styles from "@/components/sections/configurator.module.css";

const SiteFooter = dynamic(() =>
  import("@/components/sections/site-footer").then((m) => m.SiteFooter)
);

export function CrearWebExperience() {
  const { t, locale } = useLanguage();
  const { title, subtitle, eyebrow } = t.configurator;
  // El segundo tramo del título lleva el énfasis de la portada en cada idioma.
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
            <div className={styles.copy} suppressHydrationWarning data-fx="stagger">
              <p className={styles.kicker}>{eyebrow}</p>
              <h1 id="crear-web-title" className={styles.headline}>
                {split > 0 ? (
                  <>{title.slice(0, split)}<em>{title.slice(split)}</em></>
                ) : title}
              </h1>
              <p className={styles.subtitle}>{subtitle}</p>
              <div className={styles.actions}>
                <a href="#configurador">
                  {studioCopy[locale].quote}
                  <ArrowDown aria-hidden size={18} />
                </a>
                <Link href="/">
                  <ArrowLeft aria-hidden size={16} />
                  {t.nav.inicio}
                </Link>
              </div>
            </div>

            <div className={styles.portrait} aria-hidden>
              <Image
                src="/img/brand/orbita.webp"
                alt=""
                width={1000}
                height={800}
                priority
                sizes="(min-width: 800px) 42vw, 75vw"
                className={styles.orbit}
              />
              <Image
                src="/img/lumina/v2/cutout/normal.webp"
                alt=""
                width={1058}
                height={1100}
                priority
                sizes="(min-width: 800px) 35vw, 60vw"
                className={styles.lumina}
              />
            </div>
          </div>
        </section>
        <div className={styles.inner}>
          <Configurator hideHeading />
          <EntryServices />
        </div>
      </main>

      <SiteFooter />
      <LuminaWidget />
    </>
  );
}
