"use client";

import Image from "next/image";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";

import { LegacyHashRedirect } from "@/components/legacy-hash-redirect";
import { SubPageShell } from "@/components/pages/sub-page-shell";
import { StudioFaq } from "@/components/sections/studio-faq";
import { StoryArrow } from "@/components/ui/story-arrow";
import { FaWhatsapp } from "@/components/ui/wa-icon";
import { useLanguage } from "@/lib/i18n/context";
import { revealAction } from "@/lib/reveal-action";
import styles from "./contacto-page.module.css";

const breaks = { es: [1, 3], en: [2, 4], pt: [2, 4], fr: [1, 3], de: [2, 4] };

export function ContactoPage() {
  const { t, locale } = useLanguage();
  const copy = t.pages.contacto;
  const words = copy.title.split(" ");
  const latin = locale !== "ja" && locale !== "zh";
  const [a, b] = latin ? breaks[locale] : [];
  const channels = [
    {
      Icon: Mail,
      label: copy.email,
      value: "bryanf@bryanfdesign.com",
      href: "mailto:bryanf@bryanfdesign.com",
    },
    {
      Icon: Phone,
      label: copy.phone,
      value: "+52 56 6301 2505",
      href: "tel:+525663012505",
    },
  ];

  return (
    <SubPageShell>
      <section aria-labelledby="page-title" className={styles.hero}>
        <div className={styles.intro}>
          <nav className="studio-trail" aria-label={t.pages.breadcrumb}>
            <Link href="/">{t.nav.inicio}</Link>
            <span aria-current="page">{copy.eyebrow}</span>
          </nav>
          <h1 id="page-title" lang={locale} className="hero-in hero-in-up">
            {latin ? (
              <>
                {words.slice(0, a).join(" ")} <span>{words.slice(a, b).join(" ")}</span>{" "}
                <strong>{words.slice(b).join(" ")}</strong>
              </>
            ) : copy.title}
          </h1>
          <p>{copy.subtitle}</p>
        </div>
        <ul className={styles.channels}>
          <li>
            <a href="https://wa.me/525663012505" aria-label={t.closingCta.ctaSecondary}
              target="_blank" rel="noopener noreferrer" className={styles.whatsapp} onFocus={revealAction}>
              <Image priority src="/img/brand/bryan-cutout.webp" width={1122} height={1114}
                sizes="(max-width: 760px) 50vw, 24vw" alt="" />
              <FaWhatsapp />
              <span>{copy.whatsapp}</span>
              <StoryArrow />
            </a>
          </li>
          {channels.map(({ Icon, label, value, href }) => (
            <li key={href}>
              <a href={href} className={styles.direct} onFocus={revealAction}>
                <Icon aria-hidden />
                <span><small>{label}</small>{value}</span>
                <StoryArrow />
              </a>
            </li>
          ))}
        </ul>
      </section>
      <StudioFaq />
      <LegacyHashRedirect />
    </SubPageShell>
  );
}
