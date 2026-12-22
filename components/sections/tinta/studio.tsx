"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";

import { logos } from "@/components/sections/clients-marquee";
import { openLuminaChat } from "@/components/sections/lumina-feature";
import { BtnArrow, Mark } from "@/components/sections/tinta/parts";
import { ENTRY_SERVICE_PRICES } from "@/lib/catalog";
import { formatMoney } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n/context";

/** Bryan sobre la tinta y Lumina saliéndose de su bloque bosque. */
export function TintaPeople() {
  const { t } = useLanguage();

  return (
    <section
      id="conoce"
      aria-label={`${t.home.bryanCta} · ${t.home.luminaCta}`}
      className="tn-s tn-spine tn-who"
    >
      <div aria-hidden className="tn-mass" />
      <div className="tn-g">
        <div className="tn-st tn-on-ink">
          <h2 className="tn-h2">{t.about.title}</h2>
          <p className="tn-lead">{t.about.subtitle}</p>
          <Link href="/conoceme" className="tn-lnk">
            {t.home.bryanCta}
          </Link>
        </div>
        <div className="tn-prin tn-on-ink">
          {t.about.principles.map((principle) => (
            <div key={principle.title}>
              <h3 className="tn-h3">{principle.title}</h3>
              <p>{principle.body}</p>
            </div>
          ))}
        </div>

        <div className="tn-lum">
          <Image
            src="/img/lumina/v2/cutout/normal.webp"
            alt=""
            width={1058}
            height={1100}
            sizes="(min-width: 901px) 32vw, 78vw"
          />
        </div>
        <div className="tn-lumt">
          <h2 className="tn-h2">{t.lumina.name}</h2>
          <p className="tn-lead">{t.home.luminaLine}</p>
          <div className="tn-act">
            <button type="button" onClick={() => openLuminaChat()} className="tn-btn">
              {t.home.luminaChat}
              <BtnArrow />
            </button>
            <Link href="/lumina" className="tn-lnk">
              {t.home.luminaCta}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const NUMERALS = ["一", "二", "三", "四", "五"];

/** Proceso: cada paso baja un escalón de la retícula. */
export function TintaProcess() {
  const { t } = useLanguage();

  return (
    <section id="proceso" aria-label={t.process.title} className="tn-s tn-spine tn-proc">
      <div className="tn-g">
        <div className="tn-hd">
          <Mark jp="工程" label={t.nav.proceso} />
          <div>
            <h2 className="tn-h2">{t.process.title}</h2>
            <p className="tn-lead">{t.process.subtitle}</p>
          </div>
        </div>
        <ol role="list" aria-label={t.process.stepsLabel} className="tn-steps">
          {t.process.steps.map((step, index) => (
            <li key={index} className="tn-step" style={{ "--i": index } as CSSProperties}>
              <span aria-hidden lang="ja" className="tn-jp">
                {NUMERALS[index]}
              </span>
              <div>
                <h3 className="tn-h3">{step.title}</h3>
                <p>{step.content}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Largo de cada tira: desiguales a propósito, como telas colgadas. */
const STRIP_HEIGHTS = ["29rem", "26rem", "23rem", "28rem", "33rem"];

/** Servicios de entrada: cada tira abre el chat con su pregunta. */
export function TintaEntry() {
  const { t } = useLanguage();

  return (
    <section id="servicios-entrada" aria-label={t.entryServices.title} className="tn-s tn-spine tn-entry">
      <div className="tn-g">
        <div className="tn-entry-hd">
          <h2 className="tn-h2">{t.entryServices.title}</h2>
          <p className="tn-lead">{t.entryServices.subtitle}</p>
        </div>
        <ul role="list" className="tn-strips">
          {t.entryServices.items.map((item, index) => {
            const entry = ENTRY_SERVICE_PRICES.find((p) => p.id === item.id);
            const amount = entry ? formatMoney(entry.price, "MXN") : item.price;
            return (
              <li key={item.id} className="tn-strip" style={{ "--h": STRIP_HEIGHTS[index] } as CSSProperties}>
                <button type="button" onClick={() => openLuminaChat(item.question)}>
                  <span className="tn-h3">{item.name}</span>
                  <p>{item.desc}</p>
                  <span className="tn-num">
                    {entry?.from && <small>{t.trust.deliveryPrefix}</small>}
                    {amount}
                    {entry && <small>MXN</small>}
                  </span>
                  <span className="tn-ask">{t.entryServices.cta}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="tn-note">{t.entryServices.note}</p>
      </div>
    </section>
  );
}

/** Marcas que han confiado: los logotipos quietos, en tinta. */
export function TintaClients() {
  const { t } = useLanguage();

  return (
    <section aria-label={t.clients.label} className="tn-s tn-spine tn-cli">
      <div className="tn-g">
        <div className="tn-cli-hd">
          <h2 className="tn-h2">{t.clients.label}</h2>
          <Link href="/contacto#presencia" className="tn-lnk">
            {t.home.presence}
          </Link>
        </div>
        <ul role="list">
          {logos.map((logo) => (
            <li key={logo.alt}>
              {logo.crop ? (
                <svg role="img" aria-label={logo.alt} viewBox={logo.crop.viewBox}>
                  <use href={`${logo.src}#${logo.crop.id}`} />
                </svg>
              ) : (
                <Image src={logo.src} alt={logo.alt} width={logo.w} height={logo.h} sizes="150px" />
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
