"use client";

import Image from "next/image";
import { Mail, Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { MessageComposer } from "@/components/message-composer";
import { PageIntro } from "@/components/pages/page-intro";
import { SubPageShell } from "@/components/pages/sub-page-shell";
import { ClosingCta } from "@/components/sections/closing-cta";
import { Faq } from "@/components/sections/faq";
import { WorldPresence } from "@/components/sections/world-presence";
import { useLanguage } from "@/lib/i18n/context";
import { EMAIL, PHONE, WHATSAPP_URL } from "@/lib/site-nav";

/** /contacto: canales, redactor de mensaje, todas las preguntas y presencia. */
export function ContactoPage({ faqJsonLd }: { faqJsonLd: Record<string, unknown> }) {
  const { t } = useLanguage();
  const c = t.pages.contacto;

  return (
    <SubPageShell jsonLd={[faqJsonLd]}>
      <PageIntro
        crumb={t.nav.contacto}
        title={c.title}
        lead={c.subtitle}
        visual={
          <Image
            src="/img/brand/bryan-hero.webp"
            alt=""
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 50vw"
            className="object-cover object-[50%_12%]"
          />
        }
      >
        <div className="flex flex-col items-start gap-1">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn btn-lg mb-2">
            <FaWhatsapp aria-hidden className="h-5 w-5" />
            {t.cover.whatsapp}
          </a>
          <a href={EMAIL.href} className="link max-w-full break-all text-[1.125rem]">
            <Mail aria-hidden className="h-5 w-5 shrink-0" />
            <span className="sr-only">{c.email}: </span>
            {EMAIL.label}
          </a>
          <a href={PHONE.href} className="link text-[1.125rem]">
            <Phone aria-hidden className="h-5 w-5 shrink-0" />
            <span className="sr-only">{c.phone}: </span>
            {PHONE.label}
          </a>
          <p className="mt-2 text-muted-foreground">{t.duo.bryanHours}</p>
        </div>
      </PageIntro>

      <section id="mensaje" aria-labelledby="composer-title" className="band on-ice">
        <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 id="composer-title" className="display t-h2 max-w-[13ch]">
              {c.form.title}
            </h2>
            <p className="t-lead mt-4 max-w-[28rem] text-muted-foreground">{c.form.lead}</p>
          </div>
          <div className="lg:col-span-7">
            <MessageComposer />
          </div>
        </div>
      </section>

      <Faq />
      <WorldPresence />
      <ClosingCta />
    </SubPageShell>
  );
}
