"use client";

import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { Pause, Play, Globe2, Menu, X, Plus, Calculator, MoveHorizontal } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";
import { LOCALES, LOCALE_META, isLocale } from "@/lib/i18n/locales";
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
];
const logos = [
  ["koi", "Koi Arquitectura"],
  ["gecomex", "Gecomex"],
  ["mcspine", "MC Spine"],
  ["cortmart", "CortMart"],
  ["efficient-plastic-colors", "Efficient Plasticolors"],
];
const whatsapp = (text: string) => `https://wa.me/${STUDIO_FACTS.whatsapp}?text=` + encodeURIComponent(text);
const contact = whatsapp("Hola, Bryan. Me gustaría platicarte de mi proyecto.");
const shot = (slug: string) => "/img/portafolio/movil-top/" + slug + ".webp";
const nav = [
  ["Proyectos", "#casos"],
  ["Servicios", "#precios"],
  ["Estudio", "#nosotros"],
  ["Contacto", "#contacto"],
];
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

function Showcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotionPreference();
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const current = work[active];
  useEffect(() => {
    const visibility = new IntersectionObserver(([entry]) => {
      stage.current?.classList.toggle("bf-rest", !entry.isIntersecting);
    });
    if (stage.current) visibility.observe(stage.current);
    return () => visibility.disconnect();
  }, []);
  const tilt = (x = 0, y = 0) => {
    stage.current?.style.setProperty("--yaw", x + "deg");
    stage.current?.style.setProperty("--pitch", y + "deg");
  };
  const reset = () => {
    drag.current = null;
    tilt();
  };
  const still = paused || reduced;
  return (
    <div className="bf-show" aria-label="Vista móvil de proyectos" role="group">
      <div
        className={"bf-stage" + (still ? " bf-still" : "")}
        ref={stage}
        aria-hidden="true"
        onPointerDown={(e) => {
          if (still || !e.isPrimary || e.button !== 0) return;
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
        onPointerUp={reset}
        onPointerLeave={() => {
          if (!drag.current) reset();
        }}
      >
        <img
          className="bf-orbit"
          src="/img/brand/orbita.webp"
          width="1000"
          height="800"
          alt=""
          draggable={false}
        />
        <div className="bf-lift">
          <div className="bf-phone">
            {Array.from({ length: 15 }, (_, i) => (
              <i key={i} style={{ transform: "translateZ(" + (i - 15) + "px)" }} />
            ))}
            <div className="bf-glass">
              <img
                key={current.slug}
                src={shot(current.slug)}
                alt=""
                width="390"
                height="845"
                draggable={false}
              />
              <span />
            </div>
          </div>
        </div>
      </div>
      <div className="bf-control">
        <div className="bf-tabs">
          {work.map((project, i) => (
            <button
              key={project.slug}
              aria-label={"Mostrar " + project.name}
              aria-pressed={active === i}
              onClick={() => setActive(i)}
            >
              <img src={shot(project.slug)} alt="" width="39" height="84" />
            </button>
          ))}
        </div>
        <span aria-live="polite">{current.name}</span>
        {!reduced && (
          <button
            className="bf-pause"
            onClick={() => {
              reset();
              setPaused(!paused);
            }}
            aria-label={paused ? "Reanudar movimiento" : "Pausar movimiento"}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        )}
      </div>
      {!still && (
        <span aria-hidden="true" className="bf-hint">
          <MoveHorizontal size={17} /> Arrastra para girar
        </span>
      )}
    </div>
  );
}

export function Estudio({ children }: { children: ReactNode }) {
  const { t, setLocale } = useLanguage();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const [selected, setSelected] = useState(1);
  const current = work[selected];
  return (
    <div className="bf" id="inicio">
      <header
        className="bf-head bf-width"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            menu.current?.focus();
          }
        }}
      >
        <a href="#inicio" aria-label="BryanF Design, inicio">
          <img
            src="/img/brand/logo-light.png"
            alt="BryanF Design"
            width="720"
            height="253"
            className="bf-logo"
          />
        </a>
        <nav aria-label="Principal" id="bf-nav" data-open={open}>
          {nav.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
        </nav>
        <div className="bf-actions">
          <label className="bf-lang">
            <Globe2 size={17} />
            ES
            <select
              aria-label="Idioma"
              value="es"
              onChange={({ target }) => {
                if (isLocale(target.value)) setLocale(target.value);
              }}
            >
              {LOCALES.map((l) => (
                <option value={l} key={l}>
                  {LOCALE_META[l].name}
                </option>
              ))}
            </select>
          </label>
          <a className="bf-btn bf-outline" href={contact} data-track-service="estudio_header">
            <FaWhatsapp width={18} height={18} /> Hablemos
          </a>
          <button
            ref={menu}
            className="bf-menu"
            aria-controls="bf-nav"
            aria-expanded={open}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="bf-hero bf-width" id="home">
          <div className="bf-copy">
            <p className="bf-over">
              <span className="bf-star" aria-hidden="true" />
              Estudio digital · México
            </p>
            <h1>
              Diseño web
              <br />
              <em>a tu medida.</em>
            </h1>
            <p className="bf-intro">
              Soy Bryan. Diseño y desarrollo sitios web, tiendas en línea y software para negocios en
              México.
            </p>
            <div className="bf-ctas">
              <a className="bf-btn" href="#configurador">
                <Calculator size={18} />
                Cotizar mi web
              </a>
              <a className="bf-text" href="#casos">
                Ver proyectos
              </a>
            </div>
          </div>
          <Showcase />
        </section>
        <div className="bf-clients bf-width">
          <span className="bf-over">
            Marcas con las
            <br /> que he trabajado
          </span>
          {logos.map(([slug, name]) => (
            <img key={slug} alt={name} src={"/img/cv/logos/" + slug + ".webp"} loading="lazy" />
          ))}
        </div>

        <div className="bf-paper">
          <section id="casos" className="bf-work bf-width bf-pad">
            <div className="bf-heading" id="proyectos">
              <h2>Proyectos</h2>
              <a href="/casos" className="bf-text">
                Ver portafolio completo
              </a>
            </div>
            <div className="bf-split">
              <div className="bf-example" style={{ "--tone": current.color } as CSSProperties}>
                <img className="bf-blur" src={shot(current.slug)} alt="" loading="lazy" />
                <img
                  className="bf-sample"
                  key={current.slug}
                  src={shot(current.slug)}
                  width="390"
                  height="845"
                  alt={"Diseño móvil de " + current.name}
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
                      <p className="bf-over">{p.sector}</p>
                      <p>{p.text}</p>
                      <a className="bf-text" href={p.link}>
                        Explorar el proyecto
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="bf-cost bf-width bf-pad" id="precios">
            <div className="bf-heading" id="servicios">
              <h2>Servicios</h2>
              <span className="bf-over">Precios desde · MXN</span>
            </div>
            {offers.map(([label, note, price, plan]) => (
              <div className="bf-plan" key={label}>
                <h3>{label}</h3>
                <p>{note}</p>
                <strong>{price}</strong>
                <a
                  className="bf-text"
                  aria-label={"Cotizar " + label}
                  href={
                    plan
                      ? "/crear-web?plan=" + plan + "&currency=MXN#configurador"
                      : whatsapp("Hola, Bryan. Quisiera cotizar un sistema a medida para mi negocio.")
                  }
                >
                  Cotizar
                </a>
              </div>
            ))}
            <ul className="bf-terms">
              {t.v2.pricing.micro.map((term) => <li key={term}>{term}</li>)}
            </ul>
            <div className="bf-more">
              <a href="#servicios-entrada" className="bf-text">
                Tarjetas, firmas y kits digitales
              </a>
              <a href="/mantenimiento-web-mexico" className="bf-text">
                Mantenimiento
              </a>
              <a className="bf-text" href="/diseno-ux-ui-mexico">
                Diseño UX/UI
              </a>
            </div>
          </section>
        </div>
        <div className="bf-quote">
          <div className="bf-width flex flex-col gap-gutter">{children}</div>
        </div>
        <section className="bf-about bf-width" id="nosotros">
          <div className="bf-pad">
            <p className="bf-over">
              <span className="bf-star" aria-hidden="true" />
              El estudio
            </p>
            <h2>Trabajas conmigo.</h2>
            <p id="proceso">
              Soy Bryan Fernando López, diseñador UX/UI y desarrollador. Primero revisamos cómo llegan
              tus clientes y qué necesitan hacer. Luego te muestro un prototipo, desarrollo el sitio y
              te enseño a administrarlo.
            </p>
            <p>
              {STUDIO_FACTS.projects} proyectos desde {STUDIO_FACTS.since}.
              Trabajo en línea y también visito a mis clientes.
            </p>
            <a href="/conoceme" className="bf-text">
              Conoce mi trabajo
            </a>
          </div>
          <img
            src="/img/brand/bryan-hero.webp"
            loading="lazy"
            width="704"
            height="1184"
            alt="Bryan Fernando López"
          />
        </section>
        <div className="bf-paper">
          <section className="bf-faq bf-width bf-pad" id="faq">
            <div>
              <h2>
                Preguntas
                <br />
                frecuentes
              </h2>
              <a className="bf-text" href="/contacto#faq">
                Ver todas las preguntas
              </a>
            </div>
            <div>
              {t.v2.faq.items.map((f) => (
                <details key={f.q}>
                  <summary>
                    {f.q}
                    <Plus size={21} aria-hidden="true" />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
        <section className="bf-end bf-width bf-pad" id="contacto">
          <div>
            <p className="bf-over">
              <span className="bf-star" aria-hidden="true" />
              Contacto
            </p>
            <h2>Cuéntame tu idea.</h2>
            <a href={contact} className="bf-btn" data-track-service="estudio_contacto">
              <FaWhatsapp width={21} height={21} />
              Escríbeme por WhatsApp
            </a>
          </div>
          <div>
            <a className="bf-text" href="mailto:bryanf@bryanfdesign.com">
              bryanf@bryanfdesign.com
            </a>
            <p>
              Lunes a viernes, 24 horas
              <br />
              Sábado de 8:00 a 21:00
              <br />
              Domingo de 8:00 a 19:30
              <br />
              Hora del centro de México
            </p>
            <a href="https://maps.app.goo.gl/CWNcgPfAZt31K3ey6" className="bf-text">
              Ver en Google Maps
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
