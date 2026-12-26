"use client";

import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import Link from "next/link";
import { Pause, Play, Plus, Calculator, MoveHorizontal } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";
import { ProjectRing, type RingControl } from "@/components/three/project-ring";
import { StudioFaq } from "@/components/sections/studio-faq";
import { WorldPresence } from "@/components/sections/world-presence";
import { ProjectStrip } from "./project-strip";
import { projects } from "@/lib/projects";
import { studioCopy } from "@/lib/i18n/studio";
import { CONFIGURATOR_PLANS, STUDIO_FACTS } from "@/lib/catalog";
import { formatMoney } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n/context";
import { useReducedMotionPreference } from "@/lib/motion-preference";

const work = [
  {
    name: "NKMOH Café",
    slug: "nkmohcafe-com",
    sector: "Café de especialidad",
    color: "#ad6947",
    text: "El recorrido empieza en el origen del café y lleva a conocer los servicios de la marca.",
    link: "/casos#nkmohcafe-com",
  },
  {
    name: "Efficient Plasticolors",
    slug: "efficientplasticolors-com",
    sector: "Industria del plástico",
    color: "#9e285b",
    text: "El cliente sube una foto, elige un color y compara tres referencias Pantone antes de cotizar por WhatsApp.",
    link: "/casos#efficientplasticolors-com",
  },
  {
    name: "Koi Arquitectura",
    slug: "koi-arquitectura-vercel-app",
    sector: "Arquitectura",
    color: "#b9aa92",
    text: "Una galería para recorrer los espacios del despacho y contactar al equipo desde el celular.",
    link: "/casos#koi-arquitectura-vercel-app",
  },
] as const;
const logos = [
  ["koi", "Koi Arquitectura"],
  ["gecomex", "Gecomex"],
  ["mcspine", "MC Spine"],
  ["cortmart", "CortMart"],
  ["efficient-plastic-colors", "Efficient Plasticolors"],
  ["partum", "Partum Design"],
  ["indusecc", "Indusecc"],
];
const whatsapp = (text: string) => `https://wa.me/${STUDIO_FACTS.whatsapp}?text=` + encodeURIComponent(text);
const contact = whatsapp("Hola, Bryan. Me gustaría platicarte de mi proyecto.");
const shot = (slug: string) => "/img/portafolio/movil-top/" + slug + ".webp";
const priceFor = (plan: string) => {
  const option = CONFIGURATOR_PLANS.find((p) => p.id === plan);
  return option ? formatMoney(option.price, "MXN") : "Consultar";
};
const offers = [
  [
    "Landing page",
    "Una página enfocada en un servicio, campaña o lanzamiento.",
    priceFor("landing"),
    "landing",
  ],
  [
    "Sitio completo",
    "Presenta tu negocio, servicios y proyectos en distintas secciones.",
    priceFor("full"),
    "full",
  ],
  [
    "Software a medida",
    "Conecta pedidos, inventario o atención a clientes en un sistema propio.",
    "$10,000",
    "",
  ],
];

const previews = [
  ...work,
  ...projects.filter((p) => ["haften-lyart-vercel-app", "mixteca-web-vercel-app"].includes(p.slug)),
];
const PROJECT_MS = 5000;

function Showcase() {
  const { t, locale } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const ring = useRef<RingControl>(null);
  const reduced = useReducedMotionPreference();
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const current = previews[active];
  const still = paused || reduced;
  const autoplay = visible && !still && !dragging;

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    let inView = true;
    const update = () => {
      const root = document.documentElement;
      const run = inView && !document.hidden && !root.matches(".studio-show, .menu-open");
      node.classList.toggle("bf-rest", !run);
      setVisible(run);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(node);
    const intro = new MutationObserver(update);
    intro.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      intro.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => {
      setActive((active + 1) % previews.length);
      ring.current?.advance(1);
    }, PROJECT_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, active]);

  const change = (delta: number) => {
    if (!still) ring.current?.advance(Math.sign(delta));
    setActive((i) => (i + delta + previews.length) % previews.length);
  };
  const tilt = (x = 0, y = 0) => {
    ring.current?.tilt(x / 28, y / 22);
    stage.current?.style.setProperty("--yaw", x + "deg");
    stage.current?.style.setProperty("--pitch", y + "deg");
  };
  const reset = () => {
    drag.current = null;
    setDragging(false);
    tilt();
  };
  return (
    <div className="bf-show" aria-label={t.nav.proyectos} role="group">
      <div
        className={"bf-stage" + (still ? " bf-still" : "")}
        ref={stage}
        role="button"
        tabIndex={0}
        aria-label={t.nav.proyectos + " · " + current.name}
        aria-describedby="phone-instructions"
        onKeyDown={(e) => {
          if (![" ", "Enter", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          change(e.key === "ArrowLeft" ? -1 : 1);
        }}
        onClick={(e) => {
          if (e.detail === 0) change(1);
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          setDragging(true);
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (still) return;
          const d = drag.current;
          if (d && d.id === e.pointerId) {
            const clamp = (n: number) => Math.max(-1, Math.min(n, 1));
            tilt(clamp((e.clientX - d.x) / 130) * 58, clamp((d.y - e.clientY) / 145) * 30);
          } else if (!d && e.pointerType === "mouse") {
            const r = e.currentTarget.getBoundingClientRect();
            tilt(
              ((e.clientX - r.left - r.width / 2) / r.width) * 23,
              ((r.height / 2 - e.clientY + r.top) / r.height) * 17,
            );
          }
        }}
        onPointerCancel={reset}
        onLostPointerCapture={reset}
        onPointerUp={(e) => {
          const start = drag.current;
          if (start && start.id === e.pointerId) {
            const dx = e.clientX - start.x;
            const dy = e.clientY - start.y;
            if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) change(dx < 0 ? 1 : -1);
            else if (Math.hypot(dx, dy) < 9) change(1);
          }
          reset();
        }}
        onPointerLeave={() => {
          if (!drag.current) reset();
        }}
      >
        <div className="bf-orbit">
          <ProjectRing enabled={visible && !reduced} ref={ring} />
        </div>
        <div className="bf-lift">
          <div className="bf-phone">
            {Array.from({ length: 15 }, (_, i) => (
              <i key={i} style={{ transform: "translateZ(" + (i - 15) + "px)" }} />
            ))}
            <div className="bf-glass">
              {previews.map((project, i) => (
                <img
                  key={project.slug}
                  src={shot(project.slug)}
                  data-active={active === i}
                  alt=""
                  width="390"
                  height="845"
                  draggable={false}
                />
              ))}
              <span />
            </div>
          </div>
        </div>
      </div>
      <div className="bf-control">
        <div className="bf-tabs">
          {previews.map((project, i) => (
            <button
              key={project.slug}
              aria-label={(locale === "es" ? "Mostrar " : "") + project.name}
              aria-pressed={active === i}
              onClick={() => change(i - active)}
            >
              <img src={shot(project.slug)} alt="" width="39" height="84" />
              {autoplay && active === i && (
                <svg aria-hidden viewBox="0 0 44 44" className="bf-timer">
                  <circle cx="22" cy="22" r="21" pathLength="1" style={{ animationDuration: PROJECT_MS + "ms" }} />
                </svg>
              )}
            </button>
          ))}
        </div>
        <span aria-live={still ? "polite" : "off"}>{current.name}</span>
        {!reduced && (
          <button
            className="bf-pause"
            onClick={() => {
              reset();
              setPaused(!paused);
            }}
            aria-label={paused ? t.marquee.play : t.marquee.pause}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        )}
      </div>
      <span id="phone-instructions" className="bf-hint">
        <MoveHorizontal size={17} aria-hidden /> {studioCopy[locale].drag}
      </span>
    </div>
  );
}

export function Estudio({ children }: { children: ReactNode }) {
  const { t, locale } = useLanguage();
  const copy = studioCopy[locale];
  const es = locale === "es";
  const { landing, site, software } = t.v2.pricing.plans;
  const plans = [landing, site, software];
  const [selected, setSelected] = useState(1);
  const current = work[selected];
  return (
    <div className="bf" id="inicio">
      <main id="main-content" tabIndex={-1}>
        <section className="bf-hero bf-width" id="home">
          <div className="bf-copy">
            <p className="bf-over">
              <span className="bf-star" aria-hidden="true" />
              {copy.overline}
            </p>
            <h1>
              {copy.title}
              <br />
              <em>{copy.accent}</em>
            </h1>
            <p className="bf-intro">
              {copy.intro}
            </p>
            <div className="bf-ctas">
              <a className="bf-btn" href="#configurador">
                <Calculator size={18} />
                {copy.quote}
              </a>
              <Link prefetch={false} className="bf-text" href="/casos">
                {t.nav.verProyectos}
              </Link>
            </div>
          </div>
          <Showcase />
        </section>
        <div className="bf-clients bf-width">
          <span className="bf-over">
            {copy.brands}
          </span>
          {logos.map(([slug, name]) => (
            <img key={slug} data-brand={slug} alt={name} src={"/img/cv/logos/" + slug + ".webp"} loading="lazy" />
          ))}
        </div>

        <div className="bf-paper">
          <section id="casos" className="bf-work bf-width bf-pad">
            <div data-fx="up" className="bf-heading" id="proyectos">
              <h2>{t.nav.proyectos}</h2>
              <Link href="/casos" className="bf-text">
                {es ? "Ver portafolio completo" : t.v2.cases.allCases}
              </Link>
            </div>
            <ProjectStrip />
            <p className="bf-over bf-subheading">{t.nav.casos}</p>
            <div data-fx="up" className="bf-split">
              <div className="bf-example" style={{ "--tone": current.color } as CSSProperties}>
                <img className="bf-blur" src={shot(current.slug)} alt="" loading="lazy" />
                <img
                  className="bf-sample"
                  key={current.slug}
                  src={shot(current.slug)}
                  width="390"
                  height="845"
                  alt={current.name}
                  loading="lazy"
                />
              </div>
              <div className="bf-list">
                {work.map((p, i) => (
                  <div key={p.slug} className="bf-project">
                    <button
                      onClick={() => setSelected(i)}
                      aria-expanded={i === selected}
                      aria-controls={"bf-p" + i}
                      disabled={i === selected}
                    >
                      {p.name}
                      <Plus size={24} aria-hidden="true" />
                    </button>
                    <div id={"bf-p" + i} hidden={i !== selected}>
                      <p className="bf-over">{es ? p.sector : t.projects.descs[p.slug]}</p>
                      <p>{es ? p.text : t.projects.cases[p.slug].result}</p>
                      <a className="bf-text" href={p.link}>
                        {es ? "Explorar el proyecto" : t.v2.cases.viewCase}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="bf-cost bf-width bf-pad" id="precios">
            <div data-fx="up" className="bf-heading" id="servicios">
              <h2>{t.nav.servicios}</h2>
              <span className="bf-over">{es ? "Precios desde" : t.v2.pricing.from} · MXN</span>
            </div>
            {offers.map(([label, note, price, plan], i) => (
              <div data-fx="up" className="bf-plan" key={label}>
                <h3>{es ? label : plans[i].name}</h3>
                <p>{es ? note : plans[i].bullets[0]}</p>
                <strong>{price}</strong>
                <a
                  className="bf-text"
                  aria-label={es ? "Cotizar " + label : plans[i].cta}
                  href={
                    plan
                      ? "/crear-web?plan=" + plan + "&currency=MXN#configurador"
                      : whatsapp(software.msg)
                  }
                >
                  {copy.quoteShort}
                </a>
              </div>
            ))}
            <ul className="bf-terms">
              {t.v2.pricing.micro.map((term) => <li key={term}>{term}</li>)}
            </ul>
            <div className="bf-more">
              <a href="#servicios-entrada" className="bf-text">
                {copy.more}
              </a>
              <a href="/mantenimiento-web-mexico" className="bf-text">
                {t.footer.services.mantenimientoWeb}
              </a>
              <a className="bf-text" href="/diseno-ux-ui-mexico">
                {es ? "Diseño UX/UI" : t.footer.services.uxUi}
              </a>
            </div>
          </section>
        </div>
        <div className="bf-quote">
          <div className="bf-width flex flex-col">{children}</div>
        </div>
        <section className="bf-about bf-width" id="nosotros">
          <div data-fx="up" className="bf-pad">
            <p className="bf-over">
              <span className="bf-star" aria-hidden="true" />
              {es ? "El estudio" : copy.studio}
            </p>
            <h2>{es ? "Trabajas conmigo." : t.v2.about.title}</h2>
            <p id="proceso">
              {es ? "Soy Bryan Fernando López, diseñador UX/UI y desarrollador. Primero revisamos cómo llegan tus clientes y qué necesitan hacer. Luego te muestro un prototipo, desarrollo el sitio y te enseño a administrarlo." : t.about.subtitle}
            </p>
            <p>
              {es ? `${STUDIO_FACTS.projects} proyectos desde ${STUDIO_FACTS.since}. Trabajo en línea y también visito a mis clientes.` : t.v2.about.line}
            </p>
            <Link href="/conoceme" className="bf-text">
              {es ? "Conoce mi trabajo" : t.v2.about.cta}
            </Link>
            <a href="#presencia" className="bf-text">{t.world.title}</a>
            <Link href="/cv" className="bf-text">CV</Link>
          </div>
          <img
            src="/img/brand/bryan-hero.webp"
            loading="lazy"
            width="704"
            height="1184"
            alt="Bryan Fernando López"
          />
        </section>
        <div className="bf-width bf-presence">
          <WorldPresence />
        </div>
        <StudioFaq />
        <section data-fx="up" className="bf-end bf-width bf-pad" id="contacto">
          <div>
            <p className="bf-over">
              <span className="bf-star" aria-hidden="true" />
              {t.nav.contacto}
            </p>
            <h2>{es ? "Cuéntame tu idea." : t.closingCta.title}</h2>
            <a href={es ? contact : whatsapp(t.v2.hero.whatsappMsg)} className="bf-btn" data-track-service="estudio_contacto">
              <FaWhatsapp width={21} height={21} />
              {es ? "Escríbeme por WhatsApp" : t.closingCta.ctaSecondary}
            </a>
          </div>
          <div>
            <a className="bf-text" href="mailto:bryanf@bryanfdesign.com">
              bryanf@bryanfdesign.com
            </a>
            <p>
              {es ? <>Lunes a viernes, 24 horas
              <br />
              Sábado de 8:00 a 21:00
              <br />
              Domingo de 8:00 a 19:30
              <br />
              Hora del centro de México</> : t.faq.items[2].content}
            </p>
            <Link href="/contacto" className="bf-text">{t.pages.contacto.title}</Link>
            <br />
            <a href="https://maps.app.goo.gl/CWNcgPfAZt31K3ey6" className="bf-text">
              {es ? "Ver en Google Maps" : "Google Maps"}
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
