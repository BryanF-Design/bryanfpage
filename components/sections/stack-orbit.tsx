"use client";

import { useState } from "react";
import Link from "next/link";
import type { IconType } from "react-icons";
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

import { StoryArrow } from "@/components/ui/story-arrow";
import styles from "./profile.module.css";
import { useLanguage } from "@/lib/i18n/context";

type Category = "front" | "back" | "tools";

const stack: { Icon: IconType; label: string; category: Category; note?: "payment" }[] = [
  { Icon: SiNextdotjs, label: "Next.js", category: "front" },
  { Icon: SiReact, label: "React", category: "front" },
  { Icon: SiTypescript, label: "TypeScript", category: "front" },
  { Icon: SiJavascript, label: "JavaScript", category: "front" },
  { Icon: SiTailwindcss, label: "Tailwind CSS", category: "front" },
  { Icon: SiHtml5, label: "HTML5", category: "front" },
  { Icon: SiCss, label: "CSS3", category: "front" },
  { Icon: SiThreedotjs, label: "Three.js", category: "front" },
  { Icon: SiNodedotjs, label: "Node.js", category: "back" },
  { Icon: SiPhp, label: "PHP", category: "back" },
  { Icon: SiWordpress, label: "WordPress", category: "back" },
  // Stripe no es un lenguaje de backend: es la pasarela de pago (se filtra
  // con Herramientas y su etiqueta lo dice).
  { Icon: SiStripe, label: "Stripe", category: "tools", note: "payment" },
  { Icon: SiFigma, label: "Figma", category: "tools" },
  { Icon: SiVercel, label: "Vercel", category: "tools" },
  { Icon: SiGit, label: "Git", category: "tools" },
  { Icon: SiGithub, label: "GitHub", category: "tools" },
];

const FILTERS = ["all", "front", "back", "tools"] as const;
type Filter = (typeof FILTERS)[number];

export function StackOrbit() {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<Filter>("all");
  const tools = stack.filter((tool) => filter === "all" || tool.category === filter);

  return (
    <section id="stack" aria-label={t.stack.title} className={styles.kit}>
      <div>
        <span className={styles.kicker}>04 / {t.stack.eyebrow}</span>
        <h2>{t.stack.title}</h2>
        <p>{t.stack.subtitle}</p>
      </div>
      <div className={styles.toolbox}>
        <div role="group" aria-label={t.stack.filtersLabel} className={styles.filters}>
          {FILTERS.map((id) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {t.stack.filters[id]}
            </button>
          ))}
        </div>
        <ul aria-live="polite" key={filter} className="motion-safe:animate-in motion-safe:fade-in duration-300">
          {tools.map(({ Icon, label, category, note }) => (
            <li key={label}>
              <Icon size={21} aria-hidden />
              {label}
              <span className="sr-only"> · {note === "payment" ? t.stack.paymentGateway : t.stack.filters[category]}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.links}>
        <Link href="/casos">{t.stack.ctaPrimary} <StoryArrow /></Link>
        <Link href="/contacto">{t.stack.ctaSecondary} <StoryArrow /></Link>
      </div>
    </section>
  );
}
