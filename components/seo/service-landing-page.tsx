import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { TrackedWhatsAppLink } from "@/components/analytics/tracked-whatsapp-link";
import { PageIntro } from "@/components/pages/page-intro";
import { ClosingCta } from "@/components/sections/closing-cta";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { Steps } from "@/components/sections/steps";
import { SpanishPageLanguage } from "@/components/seo/spanish-page-language";
import { desktopShot, projects, tabletShot } from "@/lib/projects";
import {
  BRAND_NAME,
  SITE_URL,
  WHATSAPP_URL,
  getRelatedServicePages,
  type ServicePage,
} from "@/lib/seo/service-pages";
import { hostname } from "@/lib/showcase";

interface ServiceLandingPageProps {
  page: ServicePage;
}

function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

function buildServiceSchema(page: ServicePage) {
  const url = `${SITE_URL}/${page.slug}`;

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: page.serviceType,
    serviceType: page.serviceType,
    description: page.metaDescription,
    areaServed: {
      "@type": "Country",
      name: "México",
    },
    provider: {
      "@type": "ProfessionalService",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND_NAME,
      url: SITE_URL,
      image: `${SITE_URL}/img/logotipo-blanco.png`,
    },
    url,
  };
}

function buildBreadcrumbSchema(page: ServicePage) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Inicio",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: page.serviceType,
        item: `${SITE_URL}/${page.slug}`,
      },
    ],
  };
}

function buildFaqSchema(page: ServicePage) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

/** Imagen de entrada: un sitio real y distinto por servicio, con su encuadre. */
const HERO_SHOT: Record<string, { slug: string; position: string }> = {
  "desarrollo-web-mexico": { slug: "efficientplasticolors-com", position: "50% 0" },
  "diseno-web-mexico": { slug: "goldenrepublic-com-mx", position: "0 0" },
  "diseno-ux-ui-mexico": { slug: "homeflowoficial-com", position: "92% 0" },
  "paginas-web-para-negocios": { slug: "nkmohcafe-com", position: "4% 0" },
  "software-a-medida-mexico": { slug: "bravologix-com-mx", position: "42% 0" },
  "mantenimiento-web-mexico": { slug: "ndt360-com-mx", position: "50% 0" },
};

/** Los casos de la página que existen en el portafolio (con su captura). Koi
 *  abre con una pantalla casi vacía: usa la de tableta, a la altura de la casa. */
function findCases(names: string[]) {
  return names.flatMap((name) => {
    const project = projects.find((p) => p.name === name && p.shots !== false);
    if (!project) return [];
    const koi = project.slug === "koi-arquitectura-vercel-app";
    return [{ project, src: koi ? tabletShot(project.slug) : desktopShot(project.slug), position: koi ? "50% 62%" : "50% 0" }];
  });
}

/**
 * Página de un servicio: qué le pasa al negocio, cómo se resuelve, qué recibe
 * y en qué orden. Todo el texto viene de `lib/seo/service-pages.ts`.
 */
export function ServiceLandingPage({ page }: ServiceLandingPageProps) {
  const cases = findCases(page.relatedCases);
  const hero = HERO_SHOT[page.slug];

  return (
    <>
      <JsonLd data={buildServiceSchema(page)} />
      <JsonLd data={buildBreadcrumbSchema(page)} />
      <JsonLd data={buildFaqSchema(page)} />
      <SpanishPageLanguage />
      <SiteHeader spanishOnly />

      <main id="main-content" tabIndex={-1} data-language="es-only">
        <PageIntro
          id="servicio"
          spanishOnly
          crumb={page.serviceType}
          title={page.title}
          lead={page.intro}
          visual={
            hero && (
              <Image src={desktopShot(hero.slug)} alt="" fill priority sizes="(max-width: 1023px) 100vw, 50vw" className="object-cover" style={{ objectPosition: hero.position }} />
            )
          }
        >
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            <TrackedWhatsAppLink href={WHATSAPP_URL} service={page.slug} className="btn">
              <FaWhatsapp aria-hidden className="h-5 w-5" />
              Cotizar por WhatsApp
            </TrackedWhatsAppLink>
            <Link href="/#projects" className="link">
              Ver proyectos
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
        </PageIntro>

        <section id="problemas" aria-labelledby="problemas-title" className="band on-ice">
          <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-12">
            <h2 id="problemas-title" className="t-lead font-semibold lg:col-span-4 lg:pt-3">
              Lo que me cuentan muchos negocios
            </h2>
            <ul className="complaints lg:col-span-8">
              {page.problems.map((problem) => (
                <li key={problem} className="display-title">
                  {problem}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="solucion" aria-labelledby="solucion-title" className="band on-navy seam-r">
          <div className="wrap grid gap-x-12 gap-y-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 id="solucion-title" className="display t-h2 max-w-[15ch]">
                De principio a fin, con la misma persona
              </h2>
              <p className="t-lead mt-5 max-w-[40rem]">{page.solution}</p>
              <TrackedWhatsAppLink href={WHATSAPP_URL} service={page.slug} className="btn mt-8">
                Cotizar este servicio
              </TrackedWhatsAppLink>
            </div>
            <div className="lg:col-span-5">
              <h3 className="display-title t-h3">Lo que recibes</h3>
              <ul className="mt-4 border-t border-border">
                {page.deliverables.map((item) => (
                  <li key={item} className="border-b border-border py-4 text-[1.0625rem]">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="proceso" aria-labelledby="proceso-title" className="band on-paper">
          <div className="wrap">
            <h2 id="proceso-title" className="display t-h2">
              Cómo vamos a trabajar
            </h2>
            <div className="mt-10 lg:mt-12">
              <Steps label="Etapas del proyecto" items={page.process.map((body) => ({ body }))} />
            </div>
          </div>
        </section>

        <section id="diferenciadores" aria-labelledby="diferenciadores-title" className="on-ice relative overflow-hidden pt-[var(--section-y)]">
          <div className="wrap grid items-end gap-x-12 lg:grid-cols-12">
            <div className="lg:col-span-7 lg:pb-[var(--section-y)]">
              <h2 id="diferenciadores-title" className="display t-h2 max-w-[13ch]">
                Por qué hacerlo con {BRAND_NAME}
              </h2>
              <ul className="feature-list mt-7 max-w-[36rem] gap-4 text-[clamp(1.125rem,1rem+0.6vw,1.375rem)]">
                {page.differentiators.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <Image src="/img/brand/bryan-cutout.webp" alt="" width={1122} height={1114} sizes="(max-width: 1023px) 88vw, 50vw" className="bust lg:col-span-5" />
          </div>
        </section>

        {cases.length > 0 && (
          <section id="casos" aria-labelledby="casos-title" className="band on-navy">
            <div className="wrap">
              <h2 id="casos-title" className="display t-h2">
                Trabajo que puedes abrir y revisar
              </h2>
              <p className="t-lead mt-4 max-w-[40rem] text-muted-foreground">
                Estos proyectos están en línea y son parte de mi portafolio. Ábrelos para ver cómo resolví casos parecidos al tuyo.
              </p>
              <ul className="strips mt-10 lg:mt-14" style={{ "--cols": cases.length } as CSSProperties}>
                {cases.map(({ project, src, position }) => (
                  <li key={project.slug}>
                    <a href={project.url} target="_blank" rel="noopener noreferrer" className="strip group">
                      <span aria-hidden className="strip__img">
                        <span>
                          <Image src={src} alt="" fill sizes="(max-width: 1023px) 100vw, 50vw" className="object-cover" style={{ objectPosition: position }} />
                        </span>
                      </span>
                      <span className="strip__text">
                        <span className="display-title t-h4 block lg:text-[1.625rem]">{project.name}</span>
                        <span className="block text-muted-foreground">{project.desc}</span>
                        <span className="link mt-1">
                          Abrir {hostname(project.url)}
                          <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0" />
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section id="preguntas" aria-labelledby="preguntas-title" className="band on-ice">
          <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="preguntas-title" className="display t-h2 max-w-[12ch]">
                Lo que suelen preguntarme
              </h2>
              <TrackedWhatsAppLink href={WHATSAPP_URL} service={page.slug} className="link mt-4">
                <FaWhatsapp aria-hidden className="h-[1.125rem] w-[1.125rem]" />
                Preguntar por WhatsApp
              </TrackedWhatsAppLink>
            </div>
            <AnswerList items={page.faqs} />
          </div>
        </section>

        <RelatedLinks title="Otros servicios que te pueden servir" links={getRelatedServicePages(page).map((r) => ({ href: `/${r.slug}`, label: r.serviceType }))} />

        <ClosingCta
          spanishOnly
          title="Cuéntame qué necesitas construir o mejorar"
          lead="Te respondo con una propuesta clara: qué te recomiendo, qué va primero, cuánto tiempo toma y qué necesito de ti para cotizar, sin inflar el proyecto."
        >
          <TrackedWhatsAppLink href={WHATSAPP_URL} service={page.slug} className="btn btn-navy btn-lg">
            <FaWhatsapp aria-hidden className="h-5 w-5" />
            Hablar por WhatsApp
          </TrackedWhatsAppLink>
          <Link href="/crear-web" className="link text-[1.0625rem]">
            Armar cotización
          </Link>
        </ClosingCta>
      </main>

      <SiteFooter spanishOnly />
    </>
  );
}

/** Preguntas siempre abiertas: son pocas y coinciden con los datos estructurados. */
export function AnswerList({ items }: { items: readonly { question: string; answer: string }[] }) {
  return (
    <dl className="border-t border-border lg:col-span-8">
      {items.map((faq) => (
        <div key={faq.question} className="border-b border-border py-5">
          <dt className="display-title t-h4">{faq.question}</dt>
          <dd className="mt-2 max-w-[44rem]">{faq.answer}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Enlaces a otros servicios, en filas grandes. */
export function RelatedLinks({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <nav aria-labelledby="relacionados-title" className="band on-paper">
      <div className="wrap grid gap-x-12 gap-y-6 lg:grid-cols-12">
        <h2 id="relacionados-title" className="display t-h3 max-w-[14ch] lg:col-span-4">
          {title}
        </h2>
        <ul className="border-t border-border lg:col-span-8">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="big-row display-title t-h3">
                <span>{l.label}</span>
                <ArrowRight aria-hidden className="h-6 w-6 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
