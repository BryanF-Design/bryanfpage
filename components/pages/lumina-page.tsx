"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageIntro } from "@/components/pages/page-intro";
import { SubPageShell } from "@/components/pages/sub-page-shell";
import { ClosingCta } from "@/components/sections/closing-cta";
import { Steps } from "@/components/sections/steps";
import { useLanguage } from "@/lib/i18n/context";
import { useReducedMotionPreference } from "@/lib/motion-preference";
import { openLuminaChat } from "@/lib/open-lumina";

// Enlaces preconfigurados del cotizador, en el mismo orden que
// `luminaSection.quotePresets` (sitio a medida, tienda, mantenimiento).
const QUOTE_PRESET_HREFS = [
  "/crear-web?plan=full",
  "/crear-web?plan=full&modules=ecommerce,payments",
  "/crear-web?plan=maintenance",
] as const;

const MOODS = ["normal", "enfocada", "duda", "aburrida", "dormida"] as const;

/** Lumina y sus cinco ánimos: cada toque cambia de recorte y de nombre. */
function MoodFigure() {
  const { t } = useLanguage();
  const [i, setI] = useState(0);
  const mood = MOODS[i];

  return (
    <button
      type="button"
      onClick={() => setI((n) => (n + 1) % MOODS.length)}
      className="group relative block w-full max-w-[34rem] justify-self-end text-left"
    >
      <span className="relative block aspect-[1058/1100] w-full">
        <Image
          key={mood}
          src={`/img/lumina/v2/cutout/${mood}.webp`}
          alt=""
          fill
          sizes="(max-width: 1023px) 90vw, 38vw"
          className="object-contain object-bottom duration-200 animate-in fade-in-0"
        />
      </span>
      <span className="absolute bottom-6 left-0 bg-navy px-4 py-2.5 text-ice">
        <span aria-live="polite" className="display-title t-h4 block">
          {t.luminaSection.moods[mood]}
        </span>
        <span className="block text-[0.9375rem]">{t.luminaSection.hint}</span>
      </span>
    </button>
  );
}

/** /lumina: el chat real dentro de la página, qué sabe hacer y cómo sigue. */
export function LuminaPage() {
  const { t } = useLanguage();
  const reduced = useReducedMotionPreference();
  const l = t.luminaSection;
  const media = "absolute inset-0 size-full object-cover object-[40%_12%]";

  return (
    <SubPageShell>
      <PageIntro
        id="lumina"
        crumb="Lumina"
        title={t.pages.lumina.title}
        lead={t.pages.lumina.subtitle}
        visual={
          reduced ? (
            <Image src="/img/lumina/v2/trabajando-poster.webp" alt="" fill priority sizes="50vw" className={media} />
          ) : (
            <video className={media} poster="/img/lumina/v2/trabajando-poster.webp" autoPlay loop muted playsInline preload="metadata" aria-hidden>
              <source src="/video/lumina-trabajando.webm" type="video/webm" />
              <source src="/video/lumina-trabajando.mp4" type="video/mp4" />
            </video>
          )
        }
      >
        <button type="button" onClick={() => openLuminaChat()} className="btn btn-lg">
          {t.duo.luminaCta}
        </button>
      </PageIntro>

      <section aria-labelledby="lumina-chat-heading" className="band on-ice">
        <div className="wrap grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 id="lumina-chat-heading" className="display t-h2 max-w-[12ch]">
              {l.chatTitle}
            </h2>
            <ul className="mt-8 border-t border-border">
              {l.badges.map((b) => (
                <li key={b.title} className="border-b border-border py-5">
                  <h3 className="display-title t-h4">{b.title}</h3>
                  <p className="mt-1 text-muted-foreground">{b.desc}</p>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-muted-foreground">{l.privacy}</p>
          </div>
          {/* LuminaChat se monta aquí (createPortal); el alto está reservado. */}
          <div id="lumina-chat-inline" className="min-h-[34rem] scroll-mt-28 shadow-[0_0_0_2px_hsl(var(--navy))] sm:min-h-[38rem] lg:col-span-7" />
        </div>
      </section>

      <section aria-labelledby="presets-title" className="on-electric relative overflow-hidden pt-[var(--section-y)]">
        <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-2">
          <div className="lg:pb-[var(--section-y)]">
            <h2 id="presets-title" className="display t-h2">
              {l.presetsTitle}
            </h2>
            <ul className="mt-8 border-t border-border">
              {l.quotePresets.map((label, i) => (
                <li key={label}>
                  <Link href={QUOTE_PRESET_HREFS[i]} className="big-row display-title t-h3">
                    <span>{label}</span>
                    <ArrowRight aria-hidden className="h-6 w-6 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <MoodFigure />
        </div>
      </section>

      <section id="lumina-journey" aria-labelledby="journey-title" className="band on-paper">
        <div className="wrap">
          <h2 id="journey-title" className="display t-h2 max-w-[18ch]">
            {t.luminaJourney.title}
          </h2>
          <p className="t-lead mt-4 max-w-[40rem] text-muted-foreground">{t.luminaJourney.subtitle}</p>
          <div className="mt-10 lg:mt-12">
            <Steps label={t.luminaJourney.title} items={t.luminaJourney.steps.map((s) => ({ title: s.title, body: s.desc }))} />
          </div>
        </div>
      </section>
      <ClosingCta />
    </SubPageShell>
  );
}
