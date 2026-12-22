"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";

import { openLuminaChat } from "@/components/sections/lumina-feature";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/context";

/**
 * Lumina (id="lumina"), la asesora con IA. El botón abre el chat y las tres
 * preguntas se mandan solas: Lumina contesta y lleva la página a la sección
 * que responde.
 */
export function LuminaPanel() {
  const { t } = useLanguage();
  const l = t.v2.lumina;

  return (
    <section id="lumina" aria-labelledby="lumina-title" className="panel panel-forest relative flex flex-col overflow-hidden p-6 sm:p-9">
      <p className="eyebrow">{t.home.luminaEyebrow}</p>
      <h2 id="lumina-title" className="display-title mt-3 text-[clamp(2.1rem,3.4vw,3.1rem)] text-white">
        {l.title}
      </h2>
      <p className="mt-3 max-w-[28rem] text-pretty text-[1.0625rem] leading-snug text-white">{l.line}</p>
      <ul className="relative z-[1] mt-6 flex flex-col items-start gap-2.5" aria-label={l.cta}>
        {l.chips.map((chip) => (
          <li key={chip}>
            <button
              type="button"
              onClick={() => openLuminaChat(chip)}
              className="min-h-11 rounded-full bg-forest px-4 py-2 text-left text-base font-semibold leading-tight text-white ring-[1.5px] ring-inset ring-white/70 transition-colors hover:bg-white hover:text-ink"
            >
              {chip}
            </button>
          </li>
        ))}
      </ul>
      <div className="relative z-[1] mt-auto flex flex-col items-start gap-2 pt-7">
        <Button size="lg" onClick={() => openLuminaChat()}>
          <MessageCircle aria-hidden className="h-5 w-5" />
          {l.cta}
        </Button>
        <Link href="/lumina" className="text-link inline-flex min-h-11 items-center gap-1.5 text-base font-semibold text-white">
          {t.home.luminaCta}
          <ArrowRight aria-hidden className="h-[1.125rem] w-[1.125rem]" />
        </Link>
      </div>
      <Image
        src="/img/lumina/v2/cutout/normal.webp"
        alt=""
        width={1058}
        height={1100}
        sizes="(min-width: 768px) 18rem, 50vw"
        className="pointer-events-none absolute -right-8 bottom-0 h-auto w-[46%] max-w-[16rem] max-sm:hidden"
      />
    </section>
  );
}
