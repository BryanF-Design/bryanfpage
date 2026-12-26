import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";

import { TrackedWhatsAppLink } from "@/components/analytics/tracked-whatsapp-link";
import { LuminaWidget } from "@/components/lumina-widget";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { SpanishPageLanguage } from "@/components/seo/spanish-page-language";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import "./service-edition.css";

export const number = (index: number) => String(index).padStart(2, "0");

export function ServiceEdition({ children, schema = [] }: {
  children: ReactNode;
  schema?: Record<string, unknown>[];
}) {
  return (
    <>
      {schema.map((data, i) => (
        <script key={i} type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      ))}
      <SpanishPageLanguage />
      <ScrollProgress />
      <SiteHeader spanishOnly />
      <main id="main-content" tabIndex={-1} lang="es-MX" className="edition" data-language="es-only">
        {children}
      </main>
      <SiteFooter spanishOnly />
      <LuminaWidget spanishOnly />
    </>
  );
}

export function Cover({
  id, trail, title, subhead, scale, visual, children, note,
}: {
  id: string;
  trail: string;
  title: [string, string];
  subhead?: string;
  scale: number;
  visual: ReactNode;
  children: ReactNode;
  note?: string;
}) {
  return (
    <header id={id} className="ed-cover ed-ink">
      <nav aria-label="Ruta de navegación" className="ed-trail ed-mono">
        <a href="/">Inicio</a><span aria-current="page">{trail}</span>
        {note && <span className="ed-note">{note}</span>}
      </nav>
      <div className="ed-spread">
        <h1 id={id === "servicio" ? "landing-title" : id === "barber-os" ? "barber-title" : id + "-title"} style={{ "--scale": scale } as CSSProperties}>
          {title[0]}{" "}<span>{title[1]}</span>
          {subhead && <> <small>{subhead}</small></>}
        </h1>
        <div className="ed-figure">{visual}</div>
        <div className="ed-lead">{children}</div>
      </div>
    </header>
  );
}

// Las dos capturas son del mismo sitio. El enlace lleva al proyecto publicado.
export function ProjectSpread({ desktop, mobile, name, href, detail, children }: {
  desktop: string;
  mobile?: string;
  name: string;
  href: string;
  detail: string;
  children?: ReactNode;
}) {
  return (
    <a className="ed-prototype" href={href} target="_blank" rel="noopener noreferrer">
      <span className="ed-devices">
        <span className="ed-laptop">
          <Image src={desktop} alt={`Captura del sitio de ${name}`} width={1440} height={900}
            priority sizes="(min-width: 900px) min(42vw, 680px), 78vw" />
        </span>
        {mobile && <span className="ed-mobile">
          <Image src={mobile} alt="" width={390} height={845} priority sizes="(min-width: 900px) 11vw, 22vw" />
        </span>}
        {children}
      </span>
      <span className="ed-caption">
        <span><strong>{name}</strong><span>{detail}</span></span>
        <ArrowUpRight aria-hidden />
      </span>
    </a>
  );
}

export function Chapter({ id, index, label, children }: {
  id: string;
  index: number;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="ed-title">
      <p className="ed-mono"><span>{number(index)}</span>{label}</p>
      <h2 id={id + "-title"}>{children}</h2>
    </div>
  );
}

export function Quote({ href, service, children }: { href: string; service: string; children: ReactNode }) {
  return (
    <TrackedWhatsAppLink className="ed-action" href={href} service={service}>
      {children}<ArrowUpRight size={20} aria-hidden />
    </TrackedWhatsAppLink>
  );
}

export function Questions({ items, service, href, index, title, intro }: {
  items: { question: string; answer: string }[];
  service: string;
  href: string;
  index: number;
  title: string;
  intro: string;
}) {
  return (
    <section id="preguntas" aria-labelledby="preguntas-title" className="ed-section ed-questions ed-split">
      <Chapter id="preguntas" index={index} label="Preguntas frecuentes">{title}</Chapter>
      <div className="ed-answers">
        {items.map(({ question, answer }, i) => (
          <details key={question} open={i === 0}>
            <summary>{question}<Plus aria-hidden size={22} /></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
      <div className="ed-ask">
        <p>{intro}</p>
        <Quote href={href} service={service}>Preguntar por WhatsApp</Quote>
      </div>
    </section>
  );
}

export function Related({ links, children }: {
  links: { href: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <nav className="ed-section ed-split ed-related" aria-labelledby="relacionados-title">
      <Chapter id="relacionados" index={7} label="Enlaces relacionados">{children}</Chapter>
      <div>
        {links.map(({ href, label }) => (
          <Link href={href} key={href}>{label}<ArrowUpRight aria-hidden /></Link>
        ))}
      </div>
    </nav>
  );
}

export function Closing({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section id="contacto" className="ed-section ed-cut ed-split" aria-labelledby="contacto-title">
      <Chapter id="contacto" index={8} label="Siguiente paso">{title}</Chapter>
      <div className="ed-stack">{children}</div>
    </section>
  );
}
