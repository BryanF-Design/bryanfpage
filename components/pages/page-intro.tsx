"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/context";

export function PageIntro({
  eyebrow,
  title,
  subtitle,
  aside,
  accent,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  aside: ReactNode;
  accent: string;
}) {
  const { t, locale } = useLanguage();
  const split = locale === "es" && title.endsWith(accent);
  return (
    <section aria-labelledby="page-title" className="studio-intro-panel panel-ink">
      <div className="studio-intro-grid">
        <div className="min-w-0">
          <nav className="studio-trail hero-in hero-in-fade" aria-label={t.pages.breadcrumb}>
            <Link href="/">{t.nav.inicio}</Link>
            <span aria-current="page">{eyebrow}</span>
          </nav>
          <h1 id="page-title" className="display-title hero-in hero-in-up">
            {split ? <>{title.slice(0, -accent.length)}<em>{accent}</em></> : title}
          </h1>
          <p className="hero-in hero-in-fade">{subtitle}</p>
        </div>
        <div className="hero-in hero-in-up min-w-0">{aside}</div>
      </div>
    </section>
  );
}
