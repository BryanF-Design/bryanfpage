"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { IconType } from "react-icons";
import { FaWhatsapp } from "react-icons/fa";
import {
  SiCss,
  SiFigma,
  SiGit,
  SiGithub,
  SiHtml5,
  SiJavascript,
  SiNextdotjs,
  SiNodedotjs,
  SiPhp,
  SiReact,
  SiStripe,
  SiTailwindcss,
  SiThreedotjs,
  SiTypescript,
  SiVercel,
  SiWordpress,
} from "react-icons/si";

import { PageIntro } from "@/components/pages/page-intro";
import { SubPageShell } from "@/components/pages/sub-page-shell";
import { ClosingCta } from "@/components/sections/closing-cta";
import { useLanguage } from "@/lib/i18n/context";
import { WHATSAPP_URL } from "@/lib/site-nav";

const TOOLS: { group: "front" | "back" | "tools"; items: { Icon: IconType; label: string }[] }[] = [
  {
    group: "front",
    items: [
      { Icon: SiNextdotjs, label: "Next.js" },
      { Icon: SiReact, label: "React" },
      { Icon: SiTypescript, label: "TypeScript" },
      { Icon: SiJavascript, label: "JavaScript" },
      { Icon: SiTailwindcss, label: "Tailwind CSS" },
      { Icon: SiHtml5, label: "HTML5" },
      { Icon: SiCss, label: "CSS3" },
      { Icon: SiThreedotjs, label: "Three.js" },
    ],
  },
  {
    group: "back",
    items: [
      { Icon: SiNodedotjs, label: "Node.js" },
      { Icon: SiPhp, label: "PHP" },
      { Icon: SiWordpress, label: "WordPress" },
    ],
  },
  {
    group: "tools",
    items: [
      { Icon: SiFigma, label: "Figma" },
      { Icon: SiStripe, label: "Stripe" },
      { Icon: SiVercel, label: "Vercel" },
      { Icon: SiGit, label: "Git" },
      { Icon: SiGithub, label: "GitHub" },
    ],
  },
];

/** Resalta el remate del texto (debe aparecer tal cual dentro de `text`). */
function withAccent(text: string, accent: string): ReactNode {
  const at = accent ? text.lastIndexOf(accent) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <strong className="font-semibold text-electric-deep">{accent}</strong>
      {text.slice(at + accent.length)}
    </>
  );
}

/** /conoceme: quién hace el trabajo, con qué criterio y con qué herramientas. */
export function ConocemePage() {
  const { t } = useLanguage();
  const a = t.about;

  return (
    <SubPageShell>
      <PageIntro
        crumb={t.nav.conoceme}
        title={a.title}
        lead={a.subtitle}
        visual={
          <Image src="/img/me/about-photo.png" alt={a.photoAlt} fill priority sizes="(max-width: 1023px) 100vw, 50vw" className="object-cover object-[62%_40%]" />
        }
      >
        <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn">
            <FaWhatsapp aria-hidden className="h-5 w-5" />
            {a.ctaPrimary}
          </a>
          <Link href="/#proceso" className="link">
            {a.ctaSecondary}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </div>
      </PageIntro>

      <section id="bryan" aria-labelledby="bryan-title" className="on-ice relative overflow-hidden pt-[var(--section-y)]">
        <div className="wrap grid items-end gap-x-12 lg:grid-cols-12">
          <div className="lg:col-span-7 lg:pb-[var(--section-y)]">
            <h2 id="bryan-title" className="display t-h2 max-w-[14ch]">
              {a.quote}
            </h2>
            <p className="mt-7 max-w-[42rem] text-[clamp(1.1875rem,1.05rem+0.7vw,1.5rem)] leading-[1.5]">{withAccent(a.inspiration, a.inspirationAccent)}</p>
            <ul className="slash-list mt-8 font-semibold">
              {t.cover.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
          <Image
            src="/img/brand/bryan-cutout.webp"
            alt=""
            width={1122}
            height={1114}
            sizes="(max-width: 1023px) 88vw, 50vw"
            className="bust lg:col-span-5"
          />
        </div>
      </section>

      <section aria-labelledby="creed-title" className="band on-navy">
        <div className="wrap">
          <h2 id="creed-title" className="display t-h3">
            {a.principlesLabel}
          </h2>
          <ul className="creed mt-8 lg:mt-4">
            {a.principles.map((c) => (
              <li key={c.title}>
                <h3 className="display-hit creed__word">{c.title}</h3>
                <div className="mt-4 lg:mt-0">
                  <p className="t-lead">{c.body}</p>
                  <p className="slash-list mt-3 text-muted-foreground">
                    {c.detail.split(/\s*·\s*/).map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="stack" aria-labelledby="stack-title" className="band on-paper seam-l">
        <div className="wrap grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="stack-title" className="display t-h2">
              {t.stack.title}
            </h2>
            <p className="t-lead mt-4 text-muted-foreground">{t.stack.subtitle}</p>
            <Link href="/#projects" className="link mt-4">
              {t.stack.ctaPrimary}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-8 lg:col-span-8">
            {TOOLS.map(({ group, items }) => (
              <div key={group} className="border-t border-border pt-4">
                <h3 className="display-title t-h4">{t.stack.filters[group]}</h3>
                <ul className="tools mt-2">
                  {items.map(({ Icon, label }) => (
                    <li key={label}>
                      <Icon aria-hidden className="h-5 w-5 shrink-0 text-electric-deep" />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
      <ClosingCta />
    </SubPageShell>
  );
}
