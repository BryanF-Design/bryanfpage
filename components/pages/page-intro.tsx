"use client";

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
  aside?: ReactNode;
  accent: string;
}) {
  const { t, locale } = useLanguage();
  const split = locale === "es" && title.endsWith(accent);
  return (
    <section aria-labelledby="page-title" className="studio-intro-panel panel-ink">
      <div className="studio-intro-grid">
        <div className="min-w-0">
          <nav className="studio-trail hero-in hero-in-fade" aria-label={t.pages.breadcrumb}>
            <a href="/">{t.nav.inicio}</a>
            <span aria-current="page">{eyebrow}</span>
          </nav>
          <h1 id="page-title" className="display-title hero-in hero-in-up">
            {split ? <>{title.slice(0, -accent.length)}<em>{accent}</em></> : title}
          </h1>
          <p className="hero-in hero-in-fade">{subtitle}</p>
        </div>
        {aside ? (
          <div className="hero-in hero-in-up min-w-0">{aside}</div>
        ) : (
          <div className="studio-intro-orbit" aria-hidden>
            <img alt="" src="/img/brand/orbita.webp" width="1000" height="800" />
          </div>
        )}
      </div>
    </section>
  );
}
