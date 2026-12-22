"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";

import { BtnArrow } from "@/components/sections/tinta/parts";
import { useLanguage } from "@/lib/i18n/context";

const delay = (ms: number) => ({ "--hd": `${ms}ms` }) as CSSProperties;

/**
 * Ancho aproximado de una palabra en `em` con Archivo 800 condensada en
 * mayúsculas: ~0.58 por letra latina, ~1 por ideograma o kana. Con él, la
 * palabra gigante cabe en su columna en cualquier idioma.
 */
function wordEm(word: string) {
  let em = 0;
  for (const ch of word.toUpperCase()) {
    if (/[\u3000-\u9fff\uff00-\uffef]/.test(ch)) em += 1;
    else if (/[.,;:!'’I]/.test(ch)) em += 0.3;
    else if (/[MW]/.test(ch)) em += 0.8;
    else em += 0.58;
  }
  return Math.max(em, 1);
}

/**
 * Portada: el saco negro del retrato (en duotono, su negro es la tinta de la
 * marca) se funde con el bloque de la derecha, que sigue por toda la página.
 * Las piezas se ensamblan una vez; con la intro 3D, cuando la cámara entra.
 */
export function TintaHero() {
  const { t } = useLanguage();

  return (
    <section id="home" aria-labelledby="hero-title" className="tn-s tn-hero">
      <div className="tn-stage">
        <div aria-hidden className="tn-sh tn-lime hero-in tn-in-down" />
        <div aria-hidden className="tn-sh tn-forest hero-in tn-in-left" style={delay(180)} />
        <div aria-hidden className="tn-sh tn-ink hero-in tn-in-up" style={delay(300)} />
        <Image
          src="/img/brand/bryan-tinta.webp"
          alt="Bryan F., diseñador y desarrollador web"
          width={704}
          height={1184}
          priority
          sizes="(min-width: 901px) 36rem, 65vw"
          className="tn-me hero-in tn-in-up"
          style={delay(300)}
        />
        <span aria-hidden lang="ja" className="tn-kana tn-jp hero-in tn-in-down" style={delay(500)}>
          ブライアン
        </span>
        <p className="tn-side hero-in hero-in-fade" style={delay(750)}>
          Bryan F.
          <br />
          {t.about.role}
        </p>
      </div>

      <p className="tn-tag hero-in hero-in-fade" style={delay(750)}>
        {t.hero.eyebrow}
        <small>{t.hero.available}</small>
      </p>

      <div className="tn-copy">
        <h1
          id="hero-title"
          className="tn-h1 hero-in hero-in-rise"
          style={{ "--em": wordEm(t.hero.titleHighlight).toFixed(2), ...delay(200) } as CSSProperties}
        >
          <span>{t.hero.titlePrefix} </span>
          <b>{t.hero.titleHighlight}</b>
          {/* El h1 también dice qué es el sitio (buscadores y lectores). */}
          <span className="sr-only"> {t.hero.eyebrow}</span>
        </h1>
        <p className="hero-in hero-in-fade" style={delay(650)}>
          {t.hero.subtitle}
        </p>
        <div className="tn-act hero-in hero-in-fade" style={delay(750)}>
          <Link href="#precios" className="tn-btn">
            {t.nav.armaTuWeb}
            <BtnArrow />
          </Link>
          <Link href="#projects" className="tn-lnk">
            {t.nav.verProyectos}
          </Link>
        </div>
      </div>
    </section>
  );
}
