import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check } from "lucide-react";

import { MarqueeBand } from "@/components/sections/marquee-band";
import { desktopShot, mobileShot, projects, tabletShot } from "@/lib/projects";
import {
  BRAND_NAME,
  SITE_URL,
  WHATSAPP_URL,
  getRelatedServicePages,
  type ServicePage,
} from "@/lib/seo/service-pages";
import { Chapter, Closing, Cover, ProjectSpread, Questions, Quote, Related, ServiceEdition, number } from "./service-edition";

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
    provider: { "@id": `${SITE_URL}/#organization` },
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

// La escala corresponde al ancho de la línea más larga en la tipografía de portada.
const covers: Record<string, { first: string; scale: number; featured?: string }> = {
  "desarrollo-web-mexico": { first: "Desarrollo", scale: 21, featured: "Efficient Plasticolors" },
  "diseno-web-mexico": { first: "Diseño", scale: 31 },
  "diseno-ux-ui-mexico": { first: "Diseño", scale: 31 },
  "paginas-web-para-negocios": { first: "Páginas web", scale: 18 },
  "software-a-medida-mexico": { first: "Software", scale: 26, featured: "Bravologix" },
  "mantenimiento-web-mexico": { first: "Mantenimiento", scale: 17 },
};

export function ServiceLandingPage({ page }: { page: ServicePage }) {
  const whatsapp = `${WHATSAPP_URL}?text=${encodeURIComponent(
    `Hola, Bryan. Me interesa el servicio de ${page.serviceType}. ¿Podemos revisar mi proyecto?`
  )}`;
  const cases = page.relatedCases.map((name) => ({
    name,
    project: projects.find((p) => p.name === name && p.shots !== false),
  }));
  const { first, scale, featured } = covers[page.slug];
  const maintenance = page.slug === "mantenimiento-web-mexico";
  const example = (cases.find(({ name }) => name === featured) ?? cases.find(({ project }) => project))?.project;

  return (
    <ServiceEdition schema={[buildServiceSchema(page), buildBreadcrumbSchema(page), buildFaqSchema(page)]}>
      <Cover
        id="servicio"
        trail={page.eyebrow}
        title={[first, page.serviceType.slice(first.length).trim()]}
        scale={scale}
        subhead={page.title.slice(page.serviceType.length).trim()}
        note="150+ proyectos, desde 2018"
        visual={example && (
          <ProjectSpread name={example.name} href={example.url} detail={example.participation ? "Participación en Partum Design" : example.desc || "Caso de referencia"}
            desktop={desktopShot(example.slug)} mobile={mobileShot(example.slug)} />
        )}
      >
        <p>{page.intro}</p>
        <div className="ed-actions">
          <Quote href={whatsapp} service={page.slug}>Cotizar por WhatsApp</Quote>
          <Link className="ed-link" href="/casos">Ver proyectos <ArrowUpRight size={18} aria-hidden /></Link>
        </div>
      </Cover>

      <section id="problemas" className="ed-section ed-split" aria-labelledby="problemas-title">
        <div className="ed-stack">
          <Chapter index={1} label="Lo más común" id="problemas">Lo que me cuentan muchos negocios</Chapter>
          <a className="ed-link" href="#solucion">Así lo resuelvo <ArrowDown size={18} aria-hidden /></a>
        </div>
        <ul className="ed-list">
          {page.problems.map((problem, i) => <li key={problem}><span>{number(i + 1)}</span>{problem}</li>)}
        </ul>
      </section>

      <section id="solucion" className="ed-section ed-split ed-cut" aria-labelledby="solucion-title">
        <div className="ed-stack">
          <Chapter id="solucion" index={2} label="Solución">De principio a fin, con la misma persona</Chapter>
          <p>{page.solution}</p>
          <Quote href={whatsapp} service={page.slug}>Cotizar este servicio</Quote>
        </div>
        <div className="ed-delivery">
          <h3>Lo que recibes</h3>
          <ul className="ed-list">
            {page.deliverables.map(item => <li key={item}><Check aria-hidden size={20} />{item}</li>)}
          </ul>
        </div>
      </section>

      <section id="proceso" className="ed-section" aria-labelledby="proceso-title">
        <Chapter id="proceso" index={3} label="Proceso">Cómo vamos a trabajar</Chapter>
        <ol className="ed-process">
          {page.process.map((step, i) => <li key={step}><span>{number(i + 1)}</span>{step}</li>)}
        </ol>
      </section>

      <section id="diferenciadores" className="ed-section ed-ink" aria-labelledby="diferenciadores-title">
        <div className="ed-split">
          <div className="ed-stack">
            <Chapter id="diferenciadores" index={4} label="Por qué conmigo">Por qué hacerlo con <em>{BRAND_NAME}</em></Chapter>
            <div className="ed-portrait">
              <Image src="/img/brand/bryan-cutout.webp" alt="Bryan F." width={1122} height={1114} sizes="(min-width: 900px) 25vw, 55vw" />
              <p>Lo diseño y lo programo yo.</p>
            </div>
          </div>
          <div className="ed-stack">
            <h3>Trabajas directo con quien diseña y programa</h3>
            <ul className="ed-list">
              {page.differentiators.map((item, i) => <li key={item}><span>{number(i + 1)}</span>{item}</li>)}
            </ul>
          </div>
        </div>
        <MarqueeBand words={["Diseño", "Código", "SEO", "Performance", "E-commerce", "Branding"]} />
      </section>

      <Questions items={page.faqs} service={page.slug} href={whatsapp} index={5}
        title="Lo que suelen preguntarme" intro="¿Tu duda no está aquí? Escríbeme y lo platicamos." />

      <section id="casos" className="ed-section ed-cases" aria-labelledby="casos-title">
        <div className="ed-split">
          <Chapter id="casos" index={6} label="Proyectos reales">Trabajo que puedes abrir y revisar</Chapter>
          <p>Estos son algunos de los proyectos en los que he trabajado. Puedes visitar cada sitio para conocerlo de primera mano.</p>
        </div>
        <ul>
          {cases.map(({ name, project }) => (
            <li key={name}>
              {project ? (
                <a href={project.url} target="_blank" rel="noopener noreferrer">
                  <span className="ed-case-shot">
                    <Image src={project.name === "Koi Arquitectura" ? tabletShot(project.slug) : desktopShot(project.slug)}
                      alt={`Captura del sitio de ${name}`} fill sizes="(min-width: 761px) 29vw, 89vw"
                      style={{ objectPosition: project.name === "Koi Arquitectura" ? "50% 62%" : "top" }} />
                  </span>
                  <span className="ed-caption">
                    <span><strong>{name}</strong><span>{project.desc || new URL(project.url).hostname}{project.participation && <small className="block">Participación en Partum Design</small>}</span></span>
                    <ArrowUpRight aria-hidden />
                  </span>
                </a>
              ) : name}
            </li>
          ))}
        </ul>
      </section>

      <Related links={getRelatedServicePages(page).map((item) => ({ href: "/" + item.slug, label: item.serviceType }))}>
        Otros servicios que te pueden servir
      </Related>
      <Closing title="Cuéntame qué necesitas construir o mejorar">
        <p>Te respondo con una propuesta clara. Te explico qué recomiendo, qué va primero, cuánto tiempo toma y qué necesito de ti para cotizar, sin inflar el proyecto.</p>
        <div className="ed-actions">
          <Quote href={whatsapp} service={page.slug}>Hablar por WhatsApp</Quote>
          {/* Sin JavaScript el cotizador conserva el plan inicial. WhatsApp sigue disponible. */}
          <Link
            className={maintenance ? "ed-link [@media(scripting:none)]:!hidden" : "ed-link"}
            href={maintenance ? "/crear-web?plan=maintenance#configurador" : "/crear-web#configurador"}
          >
            {maintenance ? "Cotizar mantenimiento" : "Cotizar una página web"} <ArrowUpRight aria-hidden size={18} />
          </Link>
        </div>
      </Closing>
    </ServiceEdition>
  );
}
