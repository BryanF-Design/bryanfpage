"use client";

import { ContactArrow, EditorialLine } from "./editorial";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play, MessageCircle } from "lucide-react";

import { MotionPhone, useDataSaver, type MotionControl } from "./motion-phone";
import { PHONE_VARIANT } from "./motion-variant";
import { Configurator, selectOffer } from "@/components/sections/configurator";
import { StoryArrow } from "@/components/ui/story-arrow";
import { openBethChat } from "@/components/sections/beth-feature";
import { projects, desktopShot, mobileShot as shot } from "@/lib/projects";
import { studioCopy } from "@/lib/i18n/studio";
import { CONFIGURATOR_PLANS, SOFTWARE_FROM_MXN, STUDIO_FACTS } from "@/lib/catalog";
import { formatMoney } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n/context";
import { useReducedMotionPreference } from "@/lib/motion-preference";
import { portfolioCredits } from "@/lib/portfolio-credits";
import { StudioBrands } from "./studio-brands";
import { JanuaryLink } from "@/components/january/offer";
import { WinterMoment, WinterOrbit } from "./winter-orbit";

const story = {
  es: ["Proyecto anterior", "Siguiente proyecto", "Servicios y precios", "¿Qué necesitas?", "¿Por dónde empiezo?", "Hablemos de tu proyecto", "Cotizar por WhatsApp", "El estudio", "Ver proyecto"],
  en: ["Previous project", "Next project", "Services and pricing", "What do you need?", "Where do I start?", "Let’s talk about your project", "Quote on WhatsApp", "The studio", "View project"],
  pt: ["Projeto anterior", "Próximo projeto", "Serviços e preços", "Do que você precisa?", "Por onde começar?", "Vamos falar do seu projeto", "Orçamento pelo WhatsApp", "O estúdio", "Ver projeto"],
  fr: ["Projet précédent", "Projet suivant", "Services et tarifs", "Votre besoin", "Par où commencer ?", "Parlons de votre projet", "Devis sur WhatsApp", "Le studio", "Voir le projet"],
  de: ["Vorheriges Projekt", "Nächstes Projekt", "Leistungen und Preise", "Was brauchst du?", "Wo fange ich an?", "Dein Projekt besprechen", "Anfrage per WhatsApp", "Das Studio", "Projekt ansehen"],
  ja: ["前の作品", "次の作品", "サービスと料金", "何を作りたいですか？", "どこから始める？", "プロジェクトのご相談", "WhatsAppで見積もり", "スタジオ", "作品を見る"],
  zh: ["上一个项目", "下一个项目", "服务与报价", "你需要什么？", "从哪里开始？", "聊聊你的项目", "通过 WhatsApp 询价", "工作室", "查看项目"],
};

const whatsapp = (text: string) => `https://wa.me/${STUDIO_FACTS.whatsapp}?text=` + encodeURIComponent(text);
const priceFor = (plan: string) => {
  const option = CONFIGURATOR_PLANS.find((p) => p.id === plan);
  return option ? formatMoney(option.price, "MXN") : "Consultar";
};
const previews = [
  "haften-lyart-vercel-app", "nkmohcafe-com", "efficientplasticolors-com", "koi-arquitectura-vercel-app",
  "mixteca-web-vercel-app",
].flatMap((slug) => projects.filter((p) => p.slug === slug && p.shots !== false));
const PROJECT_MS = 7200;

function Showcase() {
  const { t, locale } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const ring = useRef<MotionControl>(null);
  const saving = useDataSaver();
  const reduced = useReducedMotionPreference() || saving;
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const current = previews[active];
  const still = paused || reduced || PHONE_VARIANT === "c";
  const [reading, setReading] = useState(false);
  const autoplay = visible && !still && !dragging && !reading;
  const words = story[locale];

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
      ring.current?.advance(1, false);
    }, PROJECT_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, active]);

  const change = (delta: number) => {
    if (!still) ring.current?.advance(Math.sign(delta));
    setActive((i) => (i + delta + previews.length) % previews.length);
  };
  const tilt = (x = 0, y = 0) => {
    ring.current?.tilt(x / 15, y / 13);
  };
  const reset = () => {
    drag.current = null;
    setDragging(false);
    tilt();
  };
  return (
    <div className="bf-show" aria-label={t.nav.proyectos} role="group">
      <WinterOrbit stageRef={stage} />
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
            if (e.pointerType === "touch" && Math.abs(e.clientX - d.x) < Math.max(8, Math.abs(e.clientY - d.y))) return;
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
        <MotionPhone ref={ring} variant={PHONE_VARIANT} still={still}>
          {/* Se descarga la primera pantalla y, al entrar en vista,
              las dos adyacentes. La anterior permanece para el fundido. */}
          {previews.map((project, i) => (
            i === active || (visible && !saving && (
              i === (active + 1) % previews.length ||
              i === (active + previews.length - 1) % previews.length
            )) ? <img
              key={project.slug}
              src={shot(project.slug)}
              data-active={active === i}
              fetchPriority={active === i ? "high" : "low"}
              alt=""
              width="390"
              height="845"
              draggable={false}
            /> : null
          ))}
        </MotionPhone>
      </div>
      <div className="bf-control">
        <div className="bf-sequence" aria-hidden="true">
          {previews.map((project, i) => (
            <span key={project.slug} data-complete={i < active || (i === active && !autoplay)}>
              {i === active && autoplay && <i style={{ animationDuration: PROJECT_MS + "ms" }} />}
            </span>
          ))}
        </div>
        <div className="bf-current">
          <span aria-hidden>0{active + 1}</span>
          <Link
            prefetch={false}
            href={"/casos#proyecto-" + current.slug}
            aria-label={[
              current.name + " " + (current.participation ? portfolioCredits[locale].team : portfolioCredits[locale].preview),
              words[8], current.participation && portfolioCredits[locale].credit,
            ].filter(Boolean).join(" · ")}
            aria-live={still ? "polite" : "off"}
            onFocus={() => setReading(true)}
            onBlur={() => setReading(false)}
            onPointerEnter={() => setReading(true)}
            onPointerLeave={() => setReading(false)}
          >
            <span key={current.slug} className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 duration-300">
              {current.name}{" "}
              <small>{current.participation ? portfolioCredits[locale].team : portfolioCredits[locale].preview}</small>
            </span>
            <ArrowUpRight size={17} aria-hidden />
          </Link>
        </div>
        <div className="bf-switch">
          <button type="button" onClick={() => change(-1)} aria-label={words[0]}><ArrowLeft size={19} /></button>
          {!reduced && PHONE_VARIANT !== "c" && (
            <button
              type="button"
              className="bf-pause"
              onClick={() => { reset(); setPaused(!paused); }}
              aria-label={paused ? t.marquee.play : t.marquee.pause}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          )}
          <button type="button" onClick={() => change(1)} aria-label={words[1]}><ArrowRight size={19} /></button>
        </div>
      </div>
      <span id="phone-instructions" className="sr-only">{studioCopy[locale].drag}</span>
    </div>
  );
}

function Services() {
  const { t, locale } = useLanguage();
  const { landing, site, software } = t.v2.pricing.plans;
  const words = story[locale];
  const offers = [
    {
      plan: landing, name: locale === "es" ? "Landing page" : landing.name, price: priceFor("landing"),
      note: "Una página para presentar un servicio o lanzar una campaña.",
      image: "/img/portafolio/escritorio/epiko-vercel-app.png",
      link: "/?plan=landing&currency=MXN#configurador",
    },
    {
      plan: site, name: site.name, price: priceFor("full"),
      note: "Un sitio con espacio para tus servicios, tus proyectos y las personas que hay detrás.",
      image: desktopShot("koi-arquitectura-vercel-app"),
      link: "/?plan=full&currency=MXN#configurador",
    },
    {
      plan: software, name: software.name, price: formatMoney(SOFTWARE_FROM_MXN, "MXN"),
      note: "Conecta reservas, pedidos o inventario con la forma en que trabaja tu equipo.",
      image: "/img/cv/shots/cortmart.webp", link: whatsapp(software.msg),
    },
  ];
  return (
    <section className="bf-width bf-cost" id="precios" aria-labelledby="services-title">
      <div className="bf-cost-head" id="servicios">
        <div>
          <p className="bf-over"><span>02</span>{t.nav.servicios} · MXN</p>
          <h2 id="services-title"><EditorialLine text={words[3]} tail={locale === "de" ? 2 : 1} /></h2>
        </div>
        <a href="#configurador" className="bf-step">{studioCopy[locale].quote} <StoryArrow direction="down" progress={.5} /></a>
      </div>
      <div className="bf-offers" data-fx="stagger">
        {offers.map(({ name, price, note, plan, image, link }, i) => (
          <div className="bf-plan" key={name}>
            <a href={link} onClick={i === 2 ? undefined : selectOffer} className="bf-offer">
              <div className="bf-preview" aria-hidden>
                <Image src={image} width={1120} height={700} sizes="(max-width: 760px) 80vw, 42vw" alt="" />
              </div>
              <div className="bf-offer-copy">
                <h3>{name}</h3>
                <p>{locale === "es" ? note : plan.bullets[0]}</p>
                <strong><small>{t.v2.pricing.from}</small> {price}</strong>
                <span className="bf-offer-link">
                  {i === 2 ? words[6] : plan.cta} <StoryArrow direction={i === 2 ? "out" : "down"} />
                </span>
              </div>
            </a>
          </div>
        ))}
      </div>
      <ul className="bf-terms">
        {t.v2.pricing.micro.map((term) => <li key={term}>{term}</li>)}
      </ul>
      <div className="bf-more">
        <Link href="/crear-web#servicios-entrada">{studioCopy[locale].more} <ArrowUpRight size={16} /></Link>
        <Link href="/diseno-web-mexico">{t.footer.services.disenoWeb} <ArrowUpRight aria-hidden size={16} /></Link>
        <Link href="/software-a-medida-mexico">{t.footer.services.softwareMedida} <ArrowUpRight aria-hidden size={16} /></Link>
        <Link href="/mantenimiento-web-mexico">{t.footer.services.mantenimientoWeb} <ArrowUpRight size={16} /></Link>
        <Link href="/diseno-ux-ui-mexico">{locale === "es" ? "Diseño UX/UI" : t.footer.services.uxUi} <ArrowUpRight size={16} /></Link>
      </div>
    </section>
  );
}

export function Estudio() {
  const { t, locale } = useLanguage();
  const copy = studioCopy[locale];
  const words = story[locale];
  return (
    <div className="bf" id="inicio">
      <main id="main-content" tabIndex={-1}>
        <section className="bf-hero bf-width" id="home" aria-labelledby="bf-title">
          <div className="bf-copy">
            <p className="bf-kicker"><i aria-hidden /><span className="bf-studio-location">{copy.overline}</span><WinterMoment locale={locale} /><JanuaryLink locale={locale} /></p>
            <h1 id="bf-title">
              <span>{copy.title}</span>{" "}
              <em>{copy.accent}</em>
            </h1>
            <p className="bf-intro">{copy.intro}</p>
            <div className="bf-ctas">
              <a className="bf-btn" href="#configurador">{copy.quote}<ArrowDown aria-hidden size={21} /></a>
              <Link className="bf-text" prefetch={false} href="/casos">{t.nav.verProyectos}<ArrowUpRight aria-hidden size={18} /></Link>
            </div>
            <a href="#precios" className="bf-entry" title={words[2]}>
              <span>{t.v2.pricing.from} <b>{priceFor("landing")} MXN</b></span>
              <span>{copy.deposit}</span>
              <ArrowDown aria-hidden size={14} />
            </a>
          </div>
          <Showcase />
        </section>
        <StudioBrands label={copy.brands} controls={t.marquee} />
        <div className="bf-paper">
          <Services />
          <div className="bf-width">
            <Configurator home nextLabel={words[7]} />
          </div>
          <section className="bf-width bf-destinations" id="estudio" aria-labelledby="conversation-title">
            <p className="bf-over"><span>04</span>{words[7]}</p>
            <div className="bf-paths" data-fx="stagger">
              <Link className="bf-meet" href="/conoceme#bryan">
                <span className="bf-print-name" aria-hidden>Bryan</span>
                <Image src="/img/brand/bryan-hero.webp" width={704} height={1184} sizes="(max-width: 760px) 50vw, 26vw" alt="" />
                <span>{t.nav.conoceme}</span>
                <StoryArrow />
              </Link>
              <button type="button" onClick={() => openBethChat()}>
                <Image src="/img/beth/v2/cutout/normal.webp" width={1058} height={1100} sizes="(max-width: 760px) 28vw, 16vw" alt="" />
                <span><EditorialLine text={t.v2.beth.cta} /></span><MessageCircle aria-hidden />
              </button>
              <Link href="/contacto" className="bf-talk">
                <h2 id="conversation-title"><EditorialLine text={words[5]} tail={locale === "de" ? 1 : 2} /></h2><ContactArrow />
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
