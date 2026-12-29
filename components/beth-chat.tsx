"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Calculator, MessageCircle, RotateCcw, Send, ShieldCheck, Trash2, X } from "lucide-react";
import { StoryArrow } from "@/components/ui/story-arrow";
import { FaWhatsapp } from "@/components/ui/wa-icon";

import { advise, previousQuote, proposalName, proposalTotal } from "@/lib/beth-advisor";
import { MAX_QUESTION, redactContacts, requestHistory } from "@/lib/beth-protocol";
import { cn } from "@/lib/utils";
import { GestureIcon } from "@/components/ui/gesture-icon";
import { useFooterInView } from "@/lib/use-footer-in-view";
import { useLanguage } from "@/lib/i18n/context";
import { DICTIONARIES, type Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { STUDIO_FACTS, BARBER_OS_PLAN, ENTRY_SERVICE_PRICES, SECTION_PRICE } from "@/lib/catalog";
import { useConfiguratorInView } from "@/lib/use-configurator-in-view";
import { useReducedMotionPreference } from "@/lib/motion-preference";
import { trackEvent } from "@/lib/analytics";
import { projectCoverMobile, projects } from "@/lib/projects";
import {
  BETH_QUOTE_EVENT,
  currentSectionLabel,
  extractActions,
  isBethAction,
  bethActionHref,
  mentionedProjects,
  modulePrice,
  mxn,
  planPrice,
  quoteHref,
  requestedDestination,
  type BethAction,
  type BethPage,
  type BethQuote,
  type BethSection,
  type RequestedDestination,
} from "@/lib/beth-actions";

type Mood = "Normal" | "Enfocada" | "Duda" | "Offline";

// Avatares de 128 px (≈8 KB, WebP) recortados de los retratos nuevos de
// Beth (public/img/beth/v2/face, 256 px). Se sirven tal cual
// (`unoptimized`) para poder precargarlos: así el cambio de ánimo es
// instantáneo y el avatar nunca aparece en blanco. "Enfocada" es Beth
// trabajando en su laptop: mientras piensa la respuesta se reproduce el
// video en bucle (ver MoodAvatar) y esta imagen es su póster.
const MOOD_IMG: Record<Mood, string> = {
  Normal: "/img/beth/v2/avatar/normal.webp",
  Enfocada: "/img/beth/v2/avatar/trabajando.webp",
  Duda: "/img/beth/v2/avatar/duda.webp",
  Offline: "/img/beth/v2/avatar/dormida.webp",
};

/** Avatar del ánimo actual; "Enfocada" es el video de Beth trabajando. */
function MoodAvatar({ mood, sizes, reducedMotion }: { mood: Mood; sizes: string; reducedMotion: boolean }) {
  if (mood === "Enfocada" && !reducedMotion) {
    return (
      <video
        className="absolute inset-0 size-full object-cover"
        poster={MOOD_IMG.Enfocada}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden
      >
        <source src="/video/beth-trabajando-avatar.webm" type="video/webm" />
        <source src="/video/beth-trabajando-avatar.mp4" type="video/mp4" />
      </video>
    );
  }
  return <Image src={MOOD_IMG[mood]} alt="" fill sizes={sizes} unoptimized className="object-cover" />;
}

const NAV_SECONDS = 5;

function RouteNotice({ label, copy, cancel }: {
  label: string;
  copy: Dictionary["notFound"];
  cancel: () => void;
}) {
  const [seconds, setSeconds] = useState(NAV_SECONDS);
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds(n => Math.max(1, n - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="mx-3 mt-2 flex shrink-0 items-center gap-1 rounded-2xl bg-cream/10 pl-2 text-xs font-medium text-cream sm:text-sm">
      <span className="grid shrink-0 place-items-center text-lime [--arrow-size:1.6rem]">
        <StoryArrow progress={seconds / NAV_SECONDS} />
      </span>
      <span role="status" className="sr-only">{label} · {copy.redirecting(NAV_SECONDS)}</span>
      <span aria-hidden className="min-w-0 flex-1 px-1">{copy.redirecting(seconds)}</span>
      <button
        type="button"
        className="min-h-11 max-w-[47%] rounded-2xl px-2 font-semibold text-lime hover:underline sm:px-3"
        onClick={cancel}
      >
        {copy.stay}
      </button>
    </div>
  );
}

const projectBySlug = new Map(projects.map((p) => [p.slug, p]));

/**
 * Red de seguridad: si la persona pregunta claramente por Bryan o da un
 * presupuesto y el modelo olvidó el botón, se agrega el que corresponde.
 * Muta `actions` (máx. 5, como extractActions).
 */
const OWNER_INTENT =
  /(qui[eé]n|quien)\s+(es|est[aá])\s+(el\s+|la\s+)?(due[ñn]o|due[ñn]a|fundador|fundadora|bryan|detr[aá]s|a cargo)|\bqui[eé]n es bryan\b|who\s+(is bryan|owns|runs|founded)|owner|founder|fondateur|propri[ée]taire|gr[üu]nder|inhaber|dono|fundador/i;
const BARBER_INTENT = /barber|peluquer|sal[oó]n de belleza|barbershop|barbier|理容|理发/i;
const SHOP_INTENT = /tienda|e-?commerce|online shop|online store|boutique|loja|ショップ|网店/i;
const CONFIGURATOR_INTENT = /\b(?:cotizador|configurador|configurator)\b/i;
const PAY_INTENT = /mercado\s*pago|tarjetas?\b(?!\s+(de presentaci[oó]n|digital|imprimible))|spei|transferencia|c[oó]mo (se )?pag|formas? de pago|\b(?:pagos?|pagar)\b|pay with|payment|paiement|zahl|pagamento|支払|付款/i;
const PRICE_INTENT = /cu[aá]nto (cuesta|vale|cobras)|precio|cost|price|prix|preis|preço|料金|多少钱|landing|coûte|custa|いくら/i;
const WANT_INTENT = /quiero (armar |crear )?(mi|una?) (p[aá]gina|web|sitio)|cotiza(r|ci[oó]n)?( (una?|mi) (web|sitio|p[aá]gina))?[.!?]*$|i want (to build )?(my|a) (website|site)|je veux (créer )?mon site|quero (montar )?meu site|ich möchte meine website|サイトを作りたい|我想定制网站/i;
const EXAMPLES_INTENT = /ejemplos?|proyectos?|portafolio|portfolio|projects?|projets?|projetos?|実績|项目/i;
const MAP_INTENT = /(?:d[oó]nde|pa[ií]ses|ciudades|lugares|empresas).*(?:trabaj|cliente|proyecto)|mapa|where.*work|which countries|pays.*travaill|pa[ií]ses.*trabalh/i;
const CONTACT_INTENT = /contact|hablar con bryan|escribirle a bryan|whats ?app|correo de bryan|tel[eé]fono|e-?mail|talk to bryan|kontakt|連絡|联系/i;
const HELP_INTENT = /ay[uú]da|qu[eé] (?:haces|puedes hacer)|preguntas frecuentes|dudas|faq|help|aide|ajuda|hilfe|ヘルプ|帮助/i;
const TIME_INTENT = /tarda|tiempos?|plazos?|cu[aá]ndo|how long|wie lange|combien de temps|quanto tempo|何日|多久/i;
const BUDGET_INTENT =
  /(\$\s?\d|\d[\d,.]*\s*(mxn|pesos|mil)\b|presupuesto|budget|caro|car[ií]simo|no me alcanza|muy justo|se me hace justo|expensive|cher|teuer|caro demais)/i;

/** Intención de la pregunta (para medir qué preguntas llevan a qué sección). */
function intentOf(userText: string) {
  if (MAP_INTENT.test(userText)) return "presencia";
  if (OWNER_INTENT.test(userText)) return "bryan";
  if (BARBER_INTENT.test(userText)) return "barberias";
  if (PAY_INTENT.test(userText)) return "pago";
  if (TIME_INTENT.test(userText)) return "tiempos";
  if (WANT_INTENT.test(userText)) return "quiero_pagina";
  if (PRICE_INTENT.test(userText) || BUDGET_INTENT.test(userText)) return "precio";
  if (EXAMPLES_INTENT.test(userText)) return "proyectos";
  if (CONTACT_INTENT.test(userText)) return "contacto";
  if (HELP_INTENT.test(userText)) return "ayuda";
  return "otra";
}

function ensureIntentActions(userText: string, actions: BethAction[]) {
  const has = (kind: BethAction["kind"]) => actions.some((a) => a.kind === kind);
  const hasGo = (section: BethSection) => actions.some((a) => a.kind === "go" && a.section === section);
  const hasPage = (page: BethPage) => actions.some((a) => a.kind === "page" && a.page === page);
  if (MAP_INTENT.test(userText) && !hasGo("presencia") && actions.length < 5) actions.unshift({ kind: "go", section: "presencia" });
  if (CONTACT_INTENT.test(userText) && !hasPage("contacto") && actions.length < 5) actions.push({ kind: "page", page: "contacto" });
  for (const project of mentionedProjects(userText)) {
    if (actions.length >= 5 || actions.filter((a) => a.kind === "project").length >= 3) break;
    if (!actions.some((a) => a.kind === "project" && a.slug === project.slug)) {
      actions.push({ kind: "project", slug: project.slug });
    }
  }
  if (OWNER_INTENT.test(userText)) {
    if (!hasGo("nosotros") && actions.length < 5) actions.unshift({ kind: "go", section: "nosotros" });
  }
  if (BARBER_INTENT.test(userText) && !hasPage("barberias") && actions.length < 5) {
    actions.unshift({ kind: "page", page: "barberias" });
  }
  if (
    CONFIGURATOR_INTENT.test(userText) && !hasGo("configurador") &&
    !hasPage("cotizador") && !has("quote") && actions.length < 5
  ) {
    actions.push({ kind: "go", section: "configurador" });
  }
  // Preguntas de pago: siempre a la sección de pago (antes que cualquier otra).
  if (!SHOP_INTENT.test(userText) && PAY_INTENT.test(userText) && !hasGo("pago") && actions.length < 5) {
    actions.unshift({ kind: "go", section: "pago" });
  }
  if (WANT_INTENT.test(userText)) {
    if (!has("quote") && actions.length < 5) actions.push({ kind: "quote", quote: { plan: "landing", modules: [], sections: 0 } });
  }
  // "¿Cuánto cuesta…?" lleva a la sección de precios (las tarjetas), aunque
  // el modelo también haya armado una cotización.
  if (
    PRICE_INTENT.test(userText) &&
    !WANT_INTENT.test(userText) &&
    !BARBER_INTENT.test(userText) &&
    !has("go") &&
    actions.length < 5
  ) {
    actions.unshift({ kind: "go", section: "precios" });
  }
  if (EXAMPLES_INTENT.test(userText) && !has("project") && !has("page") && actions.length < 5) {
    actions.push({ kind: "page", page: "casos" });
  }
  // El cotizador permite continuar sin esperar una respuesta del estudio.
  if (!actions.length) actions.push({ kind: "go", section: "configurador" });
  if (BUDGET_INTENT.test(userText) && !has("quote") && !has("go") && !has("page") && actions.length < 5) {
    actions.push({ kind: "go", section: "precios" });
  }
}

interface Msg {
  role: "user" | "assistant";
  content: string;
  /** Botones que Beth dejó con su respuesta (ver lib/beth-actions). */
  actions?: BethAction[];
}

// Solo propone una configuración. El usuario elige si quiere aplicarla.
function quoteForQuestion(text: string, t: Dictionary) {
  const shop = SHOP_INTENT.test(text);
  const plan = shop || /(?:sitio|web|p[aá]gina) (?:complet[ao]|a (?:la )?medida)|full website/i.test(text) ? "full"
    : /actualiza|renovaci[oó]n|renovar (?:mi |la )?web/i.test(text) ? "update"
    : /mantenimiento|maintenance|manutenç[aã]o|wartung|保守|维护/i.test(text) ? "maintenance"
    : /landing/i.test(text) ? "landing" : null;
  if (!plan) return null;
  const modules: (keyof typeof t.configurator.modules)[] = shop ? ["ecommerce"] : [];
  const onlinePayments = /(?:con |aceptar |y )pagos?|pasarela|cobrar en l[ií]nea|with payments|avec paiement|com pagamentos|mit zahlungen|決済|在线支付/i;
  if (onlinePayments.test(text) && !/sin (?:pasarela|pagos?)|without payments/i.test(text)) {
    modules.push("payments");
  }
  const extra = text.match(/\b(\d+)\s+(?:secci(?:[oó]n|ones) (?:extra|adicional)|extra sections?)/i);
  const sections = Math.min(10, Number(extra?.[1] || 0));
  const mode = /anticipo|50\s?%/i.test(text) ? "anticipo" : /pago completo|liquidaci[oó]n/i.test(text) ? "liquidacion" : undefined;
  const quote: BethQuote = { plan, modules, sections, mode };
  const total = planPrice(plan) + modules.reduce((sum, id) => sum + modulePrice(id), 0) + sections * SECTION_PRICE;
  const scope = [t.configurator.plans[plan].name, ...modules.map(id => t.configurator.modules[id])];
  if (sections) scope.push(t.configurator.additionalSectionsLabel(sections));
  const detail = /incluye|include|comprend|inclus|enthält|含/i.test(text)
    ? t.configurator.plans[plan].includes.join(" · ")
    : t.configurator.plans[plan].desc;
  const content = `${scope.join(" + ")}<br><strong>${mxn(total)}</strong><br>${detail}`;
  return { content, quote };
}

// Sin clave o con un fallo de red, la guía ofrece las mismas respuestas
// verificadas y los mismos destinos que el sitio, en el idioma seleccionado.
function guideReply(question: string, t: Dictionary, locale: Locale, destination: RequestedDestination | null): Msg {
  const { pricing, faq, beth } = t.v2;
  const { quick } = t.beth;
  const actions: BethAction[] = [];
  const intent = intentOf(question);
  const section = destination?.kind === "go" ? destination.section : null;
  const page = destination?.kind === "page" ? destination.page : null;
  const namedProjects = mentionedProjects(question);
  const estimate = quoteForQuestion(question, t);
  const service = t.entryServices.items.find((item) =>
    item.question === question || question.toLowerCase().includes(item.name.toLowerCase())
  );
  const matchedFaq = [...faq.items, ...t.faq.items.map(({ title, content }) => ({ q: title, a: content }))]
    .find(({ q }) => q.toLowerCase() === question.toLowerCase());
  const price = (plan: string) => mxn(planPrice(plan));
  let content: string;
  if (page === "tarjeta") {
    content = locale === "es"
      ? "En la tarjeta digital de Bryan puedes guardar su contacto, compartir el código QR o escribirle por WhatsApp."
      : t.entryServices.items.find(item => item.id === "tarjetaDigital")?.desc ?? t.nav.contacto;
    actions.push({ kind: "page", page: "tarjeta" });
  } else if (service) {
    const entry = ENTRY_SERVICE_PRICES.find(({ id }) => id === service.id);
    const amount = entry ? mxn(entry.price) : service.price;
    content = `<strong>${service.name}</strong><br>${service.desc}<br>${entry?.from ? t.entryServices.fromPrice(amount) : amount}`;
    if (service.id === "tarjetaDigital") actions.push({ kind: "page", page: "tarjeta" });
    if (service.id === "landingEsencial") {
      actions.push({ kind: "quote", quote: { plan: "landing", modules: [], sections: 0 } });
    }
  } else if (section === "presencia" || intent === "presencia") {
    content = locale === "es"
      ? "Bryan ha trabajado en Partum Design, Indusecc, Teleperformance y Herman Miller. Hoy colabora con clientes en <strong>México, España y Francia</strong>."
      : t.world.subtitle;
    actions.push({ kind: "go", section: "presencia" }, { kind: "page", page: "casos" });
  } else if (section === "nosotros" || question === beth.chips[0] || intent === "bryan") {
    content = locale === "es"
      ? `<strong>Bryan Fernando López</strong> empezó a diseñar y programar en ${STUDIO_FACTS.since}. En ${STUDIO_FACTS.studioSince} fundó BryanF Design.<br>Hoy él mismo escucha tu idea, diseña tu sitio y escribe el código.`
      : `<strong>Bryan Fernando López</strong> · ${t.about.role}<br>“${t.v2.about.line}”`;
    actions.push({ kind: "go", section: "nosotros" }, { kind: "go", section: "proceso" });
  } else if (section === "proceso" || /proceso de trabajo|c[oó]mo (?:trabaja|trabajan|trabajas)\b/i.test(question)) {
    content = locale === "es"
      ? "Primero Bryan te propone un alcance y un precio. Después hablan de tu cliente ideal para definir el contenido. Él diseña, programa y publica tu sitio, y te acompaña durante el primer mes."
      : t.process.steps.map(step => step.title).join(" → ");
    actions.push({ kind: "go", section: "proceso" }, { kind: "go", section: "stack" });
  } else if (section === "stack" || /herramientas|tecnolog[ií]as|lenguajes|\bstack\b|what tools/i.test(question)) {
    content = locale === "es"
      ? "Bryan diseña en <strong>Figma</strong> y programa con React, Next.js y TypeScript. Para escenas en 3D, como el globo de esta web, usa Three.js."
      : `${t.stack.title}<br>Figma · React · Next.js · TypeScript · Three.js`;
    actions.push({ kind: "go", section: "stack" }, { kind: "page", page: "casos" });
  } else if (locale === "es" && /(?:qu[eé] le (?:gusta|inspira)|qu[eé] inspira a bryan|qu[eé] lo inspira)/i.test(question)) {
    content = "A Bryan le gustan los autos bien hechos y las redes bien armadas. En <strong>Efficient Plasticolors</strong> conectó un buscador Pantone® con WhatsApp para que puedas encontrar tu tono y pedir una cotización sin salir de la página.";
    actions.push({ kind: "project", slug: "efficientplasticolors-com" }, { kind: "go", section: "nosotros" });
  } else if (namedProjects.length || page === "casos" || question === quick[1] || intent === "proyectos") {
    const list = namedProjects.length ? namedProjects : projects.filter(p => p.featured);
    const examples = list.slice(0, 3);
    content = examples.length === 1
      ? `<strong>${examples[0].name}</strong><br>${t.projects.descs[examples[0].slug] || examples[0].desc || t.nav.proyectos}`
      : `<strong>${t.nav.proyectos}</strong><br>${examples.map(p => p.name).join(" · ")}`;
    for (const project of examples) actions.push({ kind: "project", slug: project.slug });
    actions.push({ kind: "page", page: "casos" });
  } else if (page === "contacto" || intent === "contacto") {
    content = `<strong>${t.pages.contacto.title}</strong><br>${t.pages.contacto.whatsapp} +${STUDIO_FACTS.whatsapp}<br>bryanf@bryanfdesign.com`;
    actions.push({ kind: "page", page: "contacto" });
  } else if (section === "faq" || intent === "ayuda") {
    content = locale === "es"
      ? "Puedo explicarte los precios, mostrarte proyectos o ayudarte a configurar tu web. ¿Qué necesitas?"
      : t.beth.greeting;
    actions.push({ kind: "go", section: "faq" }, { kind: "go", section: "precios" });
  } else if (section === "configurador" || (CONFIGURATOR_INTENT.test(question) && intent !== "pago" && !estimate)) {
    content = t.configurator.subtitle;
    actions.push({ kind: "go", section: "configurador" });
  } else if (section === "servicios") {
    content = t.entryServices.subtitle;
    actions.push({ kind: "go", section: "servicios" });
  } else if (intent === "barberias") {
    const { monthly, trialDays } = BARBER_OS_PLAN;
    const trial = {
      es: `al mes · ${trialDays} días de prueba gratis`,
      en: `per month · ${trialDays}-day free trial`,
      de: `pro Monat · ${trialDays} Tage kostenlos testen`,
      fr: `par mois · ${trialDays} jours d’essai gratuit`,
      pt: `por mês · ${trialDays} dias de teste grátis`,
      ja: `/月 · ${trialDays}日間無料体験`,
      zh: `/月 · 免费试用 ${trialDays} 天`,
    };
    content = `<strong>Barber OS</strong><br>$${monthly} MXN ${trial[locale]}`;
    actions.push({ kind: "page", page: "barberias" });
  } else if (estimate && intent !== "tiempos" && (intent !== "pago" || estimate.quote.modules.includes("payments"))) {
    content = estimate.content;
    actions.push({ kind: "quote", quote: estimate.quote });
  } else if (question === beth.chips[2] || intent === "pago") {
    content = pricing.micro.slice(1).join(".<br>");
    actions.push({ kind: "go", section: "pago" });
  } else if (matchedFaq && intent === "otra") {
    content = matchedFaq.a;
    actions.push({ kind: "go", section: "faq" });
  } else if (intent === "tiempos") {
    content = faq.items[0].a;
    actions.push({ kind: "go", section: "proceso" });
  } else if (/software|sistema a medida|custom system|logiciel|ソフトウェア|软件/i.test(question)) {
    content = faq.items[1].a;
    actions.push({ kind: "go", section: "precios" });
  } else if (question === quick[2] || intent === "quiero_pagina") {
    content = `<strong>${pricing.plans.landing.name} · ${price("landing")}</strong><br>${faq.items[2].a}`;
    actions.push({ kind: "quote", quote: { plan: "landing", modules: [], sections: 0 } });
  } else if (/servicio|service|leistung|serviço|サービス|服务/i.test(question)) {
    content = locale === "es"
      ? "Bryan diseña y desarrolla páginas web, tiendas en línea y software a medida. También ofrece tarjetas digitales, firmas de correo y mantenimiento."
      : Object.values(pricing.plans).map(p => p.name).join(" · ");
    actions.push({ kind: "go", section: "precios" }, { kind: "go", section: "servicios" });
  } else if (section === "precios" || question === quick[0] || question === beth.chips[1] || intent === "precio") {
    content = `${pricing.plans.landing.name} · <strong>${price("landing")}</strong><br>${pricing.plans.site.name} · <strong>${price("full")}</strong><br>${pricing.micro[1]}`;
    actions.push({ kind: "go", section: "precios" }, { kind: "go", section: "configurador" });
  } else if (/hola|buen[oa]s|hello|^hi\b|bonjour|hallo|olá|こんにちは|你好/i.test(question)) {
    content = t.configurator.subtitle;
    actions.push({ kind: "go", section: "precios" }, { kind: "go", section: "servicios" });
  } else {
    content = locale === "es"
      ? "Puedo ayudarte a definir el alcance. ¿Buscas recibir mensajes, vender productos o gestionar reservas?"
      : t.beth.errorFallback;
    actions.push({ kind: "go", section: "faq" }, { kind: "go", section: "configurador" });
  }
  if ((page === "contacto" || intent === "contacto") && actions.length < 3) actions.push({ kind: "whatsapp" });
  return { role: "assistant", content: sanitizeHtml(content), actions };
}

// sessionStorage, not localStorage: the conversation should survive a reload
// or a navigation within the site (tab close = fresh start), no backend involved.
const SESSION_KEY = "bryanf_beth_chat_v1";
const chatNotice: Record<Locale, [string, string, string]> = {
  es: ["Asesora virtual", "Guía local", "Evita datos personales. Algunas preguntas pueden enviarse a OpenAI."],
  en: ["Virtual assistant", "Local guide", "Avoid personal details. Some questions may be sent to OpenAI."],
  pt: ["Assistente virtual", "Guia local", "Evite dados pessoais. Algumas perguntas podem ser enviadas à OpenAI."],
  fr: ["Assistante virtuelle", "Guide local", "Évitez les données personnelles. Certaines questions peuvent être envoyées à OpenAI."],
  de: ["Virtuelle Assistenz", "Lokale Hilfe", "Keine persönlichen Daten eingeben. Einige Fragen können an OpenAI gesendet werden."],
  ja: ["バーチャルアシスタント", "ローカルガイド", "個人情報は入力しないでください。一部の質問はOpenAIに送信される場合があります。"],
  zh: ["虚拟助理", "本地指南", "请勿输入个人信息。部分问题可能会发送至 OpenAI。"],
};
const chatPrivacy = {
  es: ["Privacidad del chat", "Borrar conversación", "¿Borrar esta conversación de la pestaña? Tu cotización guardada se conserva."],
  en: ["Chat privacy", "Clear chat", "Clear this chat from the tab? Your saved quote will be kept."],
  pt: ["Privacidade do chat", "Apagar conversa", "Apagar esta conversa da aba? Seu orçamento será mantido."],
  fr: ["Confidentialité", "Effacer la discussion", "Effacer cette discussion de l’onglet ? Votre devis reste enregistré."],
  de: ["Datenschutz", "Chat löschen", "Chat aus diesem Tab löschen? Dein Angebot bleibt gespeichert."],
  zh: ["聊天隐私", "清除对话", "清除此标签页的聊天记录？已保存的报价会保留。"],
  ja: ["チャットのプライバシー", "会話を削除", "このタブの会話を削除しますか？保存した見積もりは残ります。"],
};
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

function readStoredMessages(): Msg[] | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed) && parsed.length <= 40 &&
      parsed.every(
        (message) =>
          message &&
          (message.role === "user" || message.role === "assistant") &&
          typeof message.content === "string" && message.content.length <= 5000
      )
    ) {
      return (parsed as Msg[]).map((message) => ({
        role: message.role,
        content: message.role === "assistant" ? sanitizeHtml(message.content) : redactContacts(message.content),
        actions: Array.isArray(message.actions) ? message.actions.filter(isBethAction) : undefined,
      }));
    }
  } catch {
    /* storage bloqueado o corrupto */
  }
  return null;
}

// Allowlist-based sanitizer for assistant HTML (defense-in-depth vs XSS).
// Runs client-side only (uses DOM); assistant messages are only added after a
// client fetch, so this is always called in the browser.
const ALLOWED = new Set([
  "STRONG",
  "B",
  "EM",
  "I",
  "BR",
  "UL",
  "OL",
  "LI",
  "P",
  "SPAN",
]);
function sanitizeHtml(html: string): string {
  if (typeof document === "undefined") return "";
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  tpl.content.querySelectorAll("*").forEach((el) => {
    if (!ALLOWED.has(el.tagName)) {
      el.replaceWith(...Array.from(el.childNodes));
      return;
    }
    for (const attr of Array.from(el.attributes)) el.removeAttribute(attr.name);
  });
  return tpl.innerHTML;
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/**
 * Teléfono con el teclado abierto: `100dvh` no se encoge (iOS lo pone encima)
 * y la caja de texto quedaba tapada o la hoja se desplazaba. Mientras la hoja
 * está abierta se mide el viewport visible y la hoja ocupa exactamente eso.
 */
function useVisualViewportBox(enabled: boolean) {
  const [box, setBox] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!enabled || !vv) {
      setBox(null);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      setBox({ height: Math.round(vv.height), top: Math.round(vv.offsetTop) });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    vv.addEventListener("resize", schedule);
    vv.addEventListener("scroll", schedule);
    return () => {
      vv.removeEventListener("resize", schedule);
      vv.removeEventListener("scroll", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled]);
  return box;
}

/**
 * ¿El resumen de pago del cotizador (#cotizador-resumen) está en pantalla?
 * Se mide en cada scroll sobre el elemento actual (el cotizador se carga en
 * diferido), igual que lib/use-configurator-in-view.ts.
 */
function usePayZoneVisible() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = document.getElementById("cotizador-resumen");
      if (!el) return setVisible(false);
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Basta con que una franja real del resumen (≥120px o la mitad de la
      // pantalla) quede entre el 10% y el 90% del alto visible.
      const shown = Math.min(r.bottom, vh * 0.9) - Math.max(r.top, vh * 0.1);
      setVisible(shown > Math.min(120, vh * 0.5));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    const timers = [400, 1500].map((ms) => window.setTimeout(schedule, ms));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      timers.forEach((id) => window.clearTimeout(id));
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);
  return visible;
}

/** La sugerencia espera hasta que la portada haya salido de la pantalla. */
function usePastHero() {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const hero = document.querySelector('#home, #bryan, [aria-labelledby="page-title"], [data-quote-hero]');
    if (!hero) {
      setPast(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return past;
}

function scrollToSection(target: HTMLElement, focus: boolean, reduced: boolean) {
  target.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
  if (focus) {
    if (!target.hasAttribute("tabindex")) {
      target.tabIndex = -1;
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    }
    target.focus({ preventScroll: true });
  }
  if (reduced) return;
  target.classList.remove("beth-spot");
  void target.offsetWidth;
  target.classList.add("beth-spot");
  window.setTimeout(() => target.classList.remove("beth-spot"), 2000);
}

export function BethChat({ spanishOnly = false }: { spanishOnly?: boolean }) {
  const language = useLanguage();
  const locale = spanishOnly ? "es" : language.locale;
  const t = DICTIONARIES[locale];
  const reducedMotion = useReducedMotionPreference();
  const [open, setOpen] = useState(false);
  const configuratorInView = useConfiguratorInView();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [guideMode, setGuideMode] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  useEffect(() => () => requestRef.current?.abort(), []);
  const [mood, setMood] = useState<Mood>("Normal");
  const [teaser, setTeaser] = useState(false);
  const [teaserDue, setTeaserDue] = useState(false);
  const isPhone = useMediaQuery("(max-width: 639px)");
  const compact = useMediaQuery("(max-width: 1023px)");
  const pastHero = usePastHero();
  const router = useRouter();
  const pathname = usePathname();
  // Con el resumen de pago en pantalla, el panel se muda a la izquierda (o,
  // si no cabe, se recoge en la píldora): nunca tapa los botones de pago.
  const payZoneVisible = usePayZoneVisible();
  const [dockLeft, setDockLeft] = useState(false);
  // /beth: el chat real vive dentro de la página (#beth-chat-inline) en
  // vez de un diálogo flotante encima de una maqueta.
  const [inlineHost, setInlineHost] = useState<HTMLElement | null>(null);
  const inlineHostRef = useRef<HTMLElement | null>(null);
  useEffect(() => { inlineHostRef.current = inlineHost; }, [inlineHost]);
  const viewportBox = useVisualViewportBox(open && isPhone);
  const greeting = locale === "es"
    ? "Hola, soy <strong>Beth</strong>. Cuéntame qué vendes o cuánto quieres invertir. Te preparo una propuesta que puedas ajustar."
    : t.beth.greeting;
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: greeting },
  ]);
  const [messagesRestored, setMessagesRestored] = useState(false);
  const [retryText, setRetryText] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const afterCloseRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const hasTeasedRef = useRef(false);
  const openRef = useRef(open);
  useEffect(() => { openRef.current = open; }, [open]);
  const footerInView = useFooterInView();

  const restoreChatFocus = useCallback(() => {
    window.setTimeout(() => {
      if (openRef.current) return;
      const opener = openerRef.current;
      if (opener?.isConnected && opener !== fabRef.current && !opener.closest("[inert]")) {
        opener.focus({ preventScroll: true });
        if (document.activeElement === opener) return;
      }
      fabRef.current?.focus({ preventScroll: true });
    });
  }, []);

  function markTeased() {
    hasTeasedRef.current = true;
    try {
      window.sessionStorage.setItem("bryanf_beth_teased", "1");
    } catch {
      /* sessionStorage bloqueado */
    }
  }

  // Broadcast open/closed so other fixed UI (the language notice banner) can
  // get out of the way instead of covering the full-screen mobile chat.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("beth:visibility", { detail: { open } }));
  }, [open]);

  // El dock flotante (WhatsApp) se apila encima de este botón mientras exista.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--beth-fab", "calc(var(--fab-size) + var(--fab-gap))");
    return () => {
      root.style.removeProperty("--beth-fab");
    };
  }, []);

  // /beth trae su lugar para el chat: ahí se muestra incrustado y el
  // diálogo flotante no se usa (antes había dos chats a la vez).
  useEffect(() => {
    const find = () => setInlineHost(document.getElementById("beth-chat-inline"));
    find();
    const id = window.setTimeout(find, 500);
    return () => window.clearTimeout(id);
  }, [pathname]);
  useEffect(() => {
    if (inlineHost) setOpen(false);
  }, [inlineHost]);

  // Si el resumen está visible, mover el panel a la izquierda donde quepa.
  // El acceso de ayuda del paso de pago también funciona en tabletas angostas.
  useEffect(() => {
    if (!open) {
      setDockLeft(false);
      return;
    }
    if (isPhone || !payZoneVisible || dockLeft) return;
    if (window.innerWidth >= 768) setDockLeft(true);
  }, [open, isPhone, payZoneVisible, dockLeft]);

  // Ancho real del botón: el dock de WhatsApp se acomoda a su lado en escritorio.
  useEffect(() => {
    const fab = fabRef.current;
    if (!fab || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--beth-fab-w", `${fab.offsetWidth}px`));
    ro.observe(fab);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--beth-fab-w");
    };
  }, []);

  // Las expresiones adicionales se necesitan solo cuando se abre el chat.
  useEffect(() => {
    if (!open && !inlineHost) return;
    const preload = () =>
      Object.values(MOOD_IMG).forEach((src) => {
        const img = new window.Image();
        img.decoding = "async";
        img.src = src;
      });
    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(preload);
      return () => window.cancelIdleCallback(handle);
    }
    const timer = window.setTimeout(preload, 1200);
    return () => window.clearTimeout(timer);
  }, [open, inlineHost]);

  // Restore only after hydration so the server and first client render match.
  useEffect(() => {
    const stored = readStoredMessages();
    if (stored?.length) setMessages(stored);
    setMessagesRestored(true);
  }, []);

  // Persist so a reload or in-site navigation doesn't drop the conversation.
  useEffect(() => {
    if (!messagesRestored || messages.length === 1) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* storage bloqueado */
    }
  }, [messages, messagesRestored]);

  // Body scroll lock only on mobile: there the chat is a full-screen sheet, so
  // the page underneath shouldn't scroll behind it. Desktop stays a corner
  // panel that never covers navigation, so its scroll is left untouched.
  useEffect(() => {
    if (!open || !isPhone) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, isPhone]);

  // If the visitor changes language before sending their first message,
  // swap the greeting too — but never touch an in-progress conversation.
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].role === "assistant"
        ? [{ role: "assistant", content: greeting }]
        : prev
    );
  }, [greeting]);

  // En una pantalla corta, el principio de la respuesta tiene prioridad
  // sobre los botones. Scroll local para no desplazar la página de fondo.
  useEffect(() => {
    const log = scrollRef.current;
    if (!log) return;
    const reply = log.querySelector<HTMLElement>("[data-last-reply]");
    const start = reply ? reply.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - 12 : log.scrollHeight;
    log.scrollTo({ top: messages.length === 1 ? 0 : start });
  }, [messages, open, loading, viewportBox?.height, inlineHost]);

  useEffect(() => {
    if (footerInView) {
      setTeaser(false);
    }
  }, [footerInView]);

  // El cotizador concentra las acciones de compra: ahí no saluda la burbuja.
  // El chat NO se cierra solo al llegar (antes se cerraba a media
  // conversación y el botón desaparecía); el botón queda en versión compacta.
  useEffect(() => {
    if (configuratorInView) setTeaser(false);
  }, [configuratorInView]);

  // En teléfono la hoja tapa toda la pantalla: es modal (fondo inert y foco
  // atrapado). Desde `sm` es una tarjeta de esquina NO modal: la página sigue
  // usable y el FAB (que muestra la ×) la cierra.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const parent = panel?.parentElement;
    const background =
      isPhone && parent
        ? Array.from(parent.children)
            .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== panel)
            .map((element) => ({ element, inert: element.inert }))
        : [];
    background.forEach(({ element }) => {
      element.inert = true;
    });

    // Con mouse se enfoca la caja de texto. En pantallas táctiles se enfoca el
    // diálogo: abrir el teclado de golpe tapaba las preguntas rápidas.
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const focusTimer = window.setTimeout(() => {
      if (finePointer) inputRef.current?.focus();
      else panel?.focus({ preventScroll: true });
    }, 120);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // Sin modal, Escape solo cierra si el foco está en el chat o su botón.
        const active = document.activeElement;
        const inChat =
          !active || active === document.body || active === fabRef.current || !!panel?.contains(active);
        if (!isPhone && !inChat) return;
        setOpen(false);
        restoreChatFocus();
        return;
      }
      if (!isPhone || event.key !== "Tab" || !panel) return;

      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.getAttribute("aria-hidden") !== "true"
      );
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      background.forEach(({ element, inert }) => {
        element.inert = inert;
      });
    };
  }, [open, isPhone, restoreChatFocus]);

  // Burbuja proactiva: saluda una sola vez si aún no abrieron el chat. Llega
  // a los 12.5 s, solo en escritorio y fuera de la portada.
  useEffect(() => {
    try {
      hasTeasedRef.current =
        hasTeasedRef.current ||
        window.sessionStorage.getItem("bryanf_beth_teased") === "1";
    } catch {
      /* sessionStorage bloqueado */
    }
    if (hasTeasedRef.current) return;
    const dueAt = window.setTimeout(() => setTeaserDue(true), 12_500);
    return () => window.clearTimeout(dueAt);
  }, []);

  const quietTeaser = compact || !!inlineHost || !!pathname?.startsWith("/crear-web");
  useEffect(() => {
    if (!teaserDue || hasTeasedRef.current || open || configuratorInView || quietTeaser) return;
    // Nunca encima del hero (ahí taparía la tarjeta destacada o los CTA).
    if (!pastHero) return;
    markTeased();
    setTeaser(true);
  }, [teaserDue, open, configuratorInView, isPhone, pastHero, quietTeaser]);

  // El acceso se conserva al desplazarse, también al consultar el total.
  // En el chat a pantalla completa o incrustado ya está la conversación.
  const hideFab = (open && isPhone) || pathname === "/beth" || !!inlineHost;

  // Si el botón de Beth se oculta (footer, chat incrustado de /beth), el
  // dock de WhatsApp baja a su lugar en vez de quedarse flotando con un hueco.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("beth-fab-hidden", hideFab);
    return () => root.classList.remove("beth-fab-hidden");
  }, [hideFab]);

  const teaserShown =
    teaser && !open && !hideFab && !footerInView && !configuratorInView && !compact && pastHero;
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("beth:teaser", { detail: { open: teaserShown } }));
  }, [teaserShown]);

  // Se retira sola a los 7 s.
  useEffect(() => {
    if (!teaser) return;
    const hideAt = window.setTimeout(() => setTeaser(false), 7_000);
    return () => window.clearTimeout(hideAt);
  }, [teaser]);

  // /beth: abrir el chat es llevar al visitante al chat de la página.
  const sendRef = useRef<(text: string) => void>(() => {});
  const focusInline = useCallback((message?: string) => {
    const host = inlineHostRef.current;
    if (!host) return;
    host.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350);
    }
    if (message) window.setTimeout(() => sendRef.current(message), 350);
  }, [reducedMotion]);

  // La navegación espera al cierre real del diálogo, incluido el desbloqueo
  // del fondo y el teclado móvil. Así no compiten dos diálogos por el foco.
  function afterClose(action: () => void) {
    if (!openRef.current || inlineHostRef.current) {
      action();
      return;
    }
    afterCloseRef.current = action;
    setOpen(false);
  }

  function finishClosing() {
    const action = afterCloseRef.current;
    afterCloseRef.current = null;
    // Con movimiento reducido la salida puede terminar antes del efecto
    // que sincroniza openRef. Si se reabre el diálogo, se borra la acción.
    action?.();
  }

  // El cambio de ruta delega la alineación al template. En la misma página
  // basta un desplazamiento, sin reabrir el panel sobre la sección elegida.
  function navigate(href: string) {
    const [path, id] = href.split("#");
    afterClose(() => {
      if (path !== pathname) {
        router.push(href, { scroll: !id });
        return;
      }
      if (!id) {
        if (window.location.hash) window.history.replaceState(null, "", path);
        window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
        return;
      }
      const target = document.getElementById(id);
      if (!target) return;
      if (window.location.hash !== `#${id}`) window.history.pushState(null, "", `#${id}`);
      if (target.hidden && path === "/casos") {
        // El índice comparte ruta con vídeos y estudios de caso.
        window.dispatchEvent(new HashChangeEvent("hashchange"));
        requestAnimationFrame(() => scrollToSection(target, true, reducedMotion));
      } else scrollToSection(target, true, reducedMotion);
    });
  }

  function goTo(action: Extract<BethAction, { kind: "go" | "page" }>) {
    if (action.kind === "go") trackEvent("beth_action", { action: "go", section: action.section });
    else trackEvent("beth_action", { action: "page", page: action.page });
    navigate(bethActionHref(action, pathname));
  }

  function pageLabel(page: BethPage) {
    const labels: Record<BethPage, string> = {
      conoceme: t.v2.about.cta,
      casos: t.nav.casos,
      contacto: t.nav.contacto,
      barberias: t.footer.services.barberias,
      software: t.footer.services.softwareMedida,
      tarjeta: locale === "es" ? "Ver la tarjeta de Bryan" : t.entryServices.items[0].name,
      cotizador: t.nav.armaTuWeb,
    };
    return labels[page];
  }

  function openProject(slug: string) {
    trackEvent("beth_action", { action: "project", slug });
    afterClose(() => {
      const hash = `#proyecto-${slug}`;
      if (pathname !== "/casos") router.push(`/casos${hash}`);
      else window.location.hash = hash;
    });
  }

  function sectionLabel(section: BethSection) {
    const labels: Record<BethSection, string> = {
      proyectos: t.nav.proyectos,
      casos: t.beth.actions.cases,
      proceso: t.nav.proceso,
      stack: locale === "es" ? "Herramientas de Bryan" : t.stack.eyebrow,
      servicios: t.nav.serviciosEntrada,
      precios: t.nav.precios,
      configurador: t.nav.armaTuWeb,
      pago: t.configurator.step3.replace(/^\d+\.\s*/, ""),
      beth: t.beth.name,
      nosotros: locale === "es" ? "Ver la historia de Bryan" : t.v2.about.cta,
      presencia: t.world.eyebrow,
      faq: t.nav.faq,
    };
    return labels[section];
  }

  // Aviso cancelable para destinos solicitados. Una nueva consulta, escribir,
  // cerrar, volver atrás o cambiar de pestaña cancelan el desplazamiento.
  const autoNavRef = useRef<number | null>(null);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const cancelAutoNav = useCallback(() => {
    if (autoNavRef.current !== null) window.clearTimeout(autoNavRef.current);
    autoNavRef.current = null;
    setPendingRoute(null);
  }, []);
  function scheduleAutoNav(destination: RequestedDestination) {
    const label = destination.kind === "go" ? sectionLabel(destination.section)
      : destination.kind === "page" ? pageLabel(destination.page)
      : projectBySlug.get(destination.slug)?.name;
    const href = bethActionHref(destination, pathname);
    if (!label || pathname + window.location.hash === href) return;
    setPendingRoute(label);
    autoNavRef.current = window.setTimeout(() => {
      cancelAutoNav();
      if ((!openRef.current && !inlineHostRef.current) || inputRef.current?.value || document.hidden) return;
      if (destination.kind === "project") openProject(destination.slug);
      else goTo(destination);
    }, NAV_SECONDS * 1000);
  }
  useEffect(() => {
    if (!open && !inlineHost) cancelAutoNav();
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancelAutoNav();
    };
    window.addEventListener("keydown", escape);
    window.addEventListener("popstate", cancelAutoNav);
    document.addEventListener("visibilitychange", cancelAutoNav);
    return () => {
      cancelAutoNav();
      window.removeEventListener("keydown", escape);
      window.removeEventListener("popstate", cancelAutoNav);
      document.removeEventListener("visibilitychange", cancelAutoNav);
    };
  }, [open, inlineHost, pathname, cancelAutoNav]);

  function openChat() {
    markTeased();
    if (!openRef.current) trackEvent("beth_open", { source: teaser ? "teaser" : "fab" });
    else cancelAutoNav();
    setTeaser(false);
    if (inlineHostRef.current) {
      focusInline();
      return;
    }
    // Abrirlo con el resumen de pago a la vista: directo a la izquierda.
    if (!openRef.current && !isPhone && payZoneVisible && window.innerWidth >= 768) setDockLeft(true);
    if (!openRef.current) {
      afterCloseRef.current = null;
      openerRef.current = fabRef.current;
    }
    setOpen((o) => !o);
    // Al abrir, de vuelta a su cara sonriente (salvo si sigue trabajando).
    setMood((m) => (m === "Enfocada" ? m : "Normal"));
  }

  // Cualquier parte del sitio puede abrir el chat (la sección de Beth lo
  // usa): `beth:open` con un mensaje opcional que se envía al instante.
  // send() vive en un ref para que el listener nunca vea estado viejo.
  useEffect(() => {
    function onOpenEvent(e: Event) {
      markTeased();
      if (!openRef.current) {
        afterCloseRef.current = null;
        const opener = document.activeElement;
        openerRef.current = opener instanceof HTMLElement && opener !== document.body ? opener : fabRef.current;
        trackEvent("beth_open", { source: "page" });
      }
      setTeaser(false);
      const message = (e as CustomEvent<{ message?: string }>).detail?.message;
      if (inlineHostRef.current) {
        focusInline(message);
        return;
      }
      setOpen(true);
      setMood((m) => (m === "Enfocada" ? m : "Normal"));
      if (message) window.setTimeout(() => {
        if (openRef.current) sendRef.current(message);
      }, 350);
    }
    window.addEventListener("beth:open", onOpenEvent);
    return () => window.removeEventListener("beth:open", onOpenEvent);
  }, [focusInline]);

  async function send(text: string, retry = false) {
    const content = redactContacts(text.trim().slice(0, MAX_QUESTION));
    if (!content || loading || requestRef.current) return;
    cancelAutoNav();
    // Reintentar sustituye la última respuesta local sin repetir la pregunta.
    const next: Msg[] = retry
      ? messages.slice(0, -1)
      : [...messages, { role: "user", content }];
    setMessages(next);
    if (!retry) setInput("");
    setRetryText(null);
    // Un destino inequívoco se responde desde el sitio sin depender de la
    // latencia, disponibilidad o decisiones del modelo.
    const destination = requestedDestination(content);
    const suggestion = !destination && locale === "es" ? advise(content, previousQuote(messages)) : null;
    if (suggestion) {
      setMessages([...next, { role: "assistant", ...suggestion }]);
      setMood("Normal");
      return;
    }
    const known = [...t.beth.quick, ...t.v2.beth.chips, ...t.entryServices.items.map(i => i.question),
      ...t.v2.faq.items.map(item => item.q), ...t.faq.items.map(item => item.title)].includes(content);
    if (destination || guideMode || known) {
      setMessages([...next, guideReply(content, t, locale, destination)]);
      setMood("Normal");
      if (destination) scheduleAutoNav(destination);
      return;
    }
    setLoading(true);
    setMood("Enfocada");
    const controller = new AbortController();
    requestRef.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 18_000);
    try {
      const res = await fetch("/api/openai-chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "x-beth-guide": "1" },
        body: JSON.stringify({ messages: requestHistory(next), locale, section: currentSectionLabel() }),
      });
      const data = await res.json();
      if (data?.mode === "guide" || res.status === 429) {
        setGuideMode(true);
        setMessages([...next, guideReply(content, t, locale, null)]);
        setMood("Normal");
        return;
      }
      const reply = data?.choices?.[0]?.message?.content;
      if (!res.ok || typeof reply !== "string" || !reply.trim()) throw new Error();
      const parsed = extractActions(reply);
      const actions = parsed.actions.filter(action =>
        action.kind !== "whatsapp" || CONTACT_INTENT.test(content) || /contrato|visita|cita con|persona|humano/i.test(content)
      );
      const quote = actions.find(a => a.kind === "quote");
      // El importe de un botón nunca procede del texto libre del modelo.
      const total = quote?.kind === "quote" ? proposalTotal(quote.quote) : 0;
      const text = total && locale === "es"
        ? parsed.text + "<br><strong>Total en el cotizador · " + mxn(total) + "</strong>" : parsed.text;
      ensureIntentActions(content, actions);
      setMessages([...next, { role: "assistant", content: sanitizeHtml(text), actions }]);
      setMood("Normal");
    } catch {
      setMessages([...next, guideReply(content, t, locale, null)]);
      setMood(navigator.onLine ? "Duda" : "Offline");
      setRetryText(content);
    } finally {
      window.clearTimeout(timer);
      requestRef.current = null;
      setLoading(false);
    }
  }
  useEffect(() => { sendRef.current = send; });

  function applyQuote(quote: BethQuote) {
    trackEvent("beth_action", { action: "quote", plan: quote.plan });
    const href = quoteHref(quote, pathname);
    afterClose(() => {
      const target = document.getElementById("configurador");
      // En otra ruta el cotizador inicializa la propuesta desde los parámetros.
      // Si ya está montado, su estado y su URL se actualizan sin recargar.
      if (!target || (pathname !== "/" && pathname !== "/crear-web")) {
        router.push(href, { scroll: false });
        return;
      }
      // Atrás permite comparar con una oferta anterior, sin duplicar la misma.
      if (window.location.pathname + window.location.search + window.location.hash !== href) {
        window.history.pushState(null, "", href);
      }
      window.dispatchEvent(new CustomEvent(BETH_QUOTE_EVENT, { detail: quote }));
      scrollToSection(target, true, reducedMotion);
    });
  }

  function whatsappHref() {
    const quote = previousQuote(messages);
    const summary = quote && locale === "es"
      ? proposalName(quote) + " · " + mxn(proposalTotal(quote)) + " · " + (quote.mode === "anticipo" ? "50 % de anticipo" : "pago completo")
      : "";
    const text = [t.beth.actions.whatsappIntro, summary].filter(Boolean).join("\n");
    return `https://wa.me/${STUDIO_FACTS.whatsapp}?text=${encodeURIComponent(text)}`;
  }

  function renderActions(actions: BethAction[]) {
    const cards = actions.filter((a): a is Extract<BethAction, { kind: "project" }> => a.kind === "project");
    const seen = new Set<string>();
    const buttons = actions.filter((a) => a.kind !== "project").filter((a) => {
      const key = a.kind === "go" || a.kind === "page" ? bethActionHref(a, pathname) : a.kind;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const pill =
      "group inline-flex min-h-11 max-w-full items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-left text-sm font-semibold transition-colors";
    return (
      <div className="flex w-full flex-col gap-2 self-start">
        {cards.length > 0 && (
          <ul role="list" className="-mx-1 -my-1 flex snap-x gap-2 overflow-x-auto px-1 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {cards.map(({ slug }) => {
              const project = projectBySlug.get(slug);
              if (!project) return null;
              const desc = t.projects.descs[slug] || project.desc;
              return (
                <li key={slug} className="w-[11.5rem] shrink-0 snap-start">
                  <a
                    href={`/casos#proyecto-${slug}`}
                    onClick={(event) => {
                      cancelAutoNav();
                      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      openProject(slug);
                    }}
                    className="group flex h-full items-center gap-2.5 rounded-[1.1rem] bg-white p-1.5 pr-2.5 ring-1 ring-ink/[0.08] transition-shadow hover:shadow-soft"
                  >
                    {/* La miniatura sobresale de la ficha, como las capturas del portafolio. */}
                    <span className="relative -my-3 h-[4.5rem] w-11 shrink-0 overflow-hidden rounded-[0.6rem] bg-ink shadow-[0_10px_18px_-10px_hsl(var(--ink)/0.6)] ring-2 ring-white transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:-rotate-3">
                      <Image src={projectCoverMobile(project)} alt="" fill sizes="44px" className="object-cover object-top" />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[0.875rem] font-bold text-ink">{project.name}</span>
                      <span className="mt-0.5 line-clamp-2 text-xs text-ink/60">{desc}</span>
                    </span>
                    <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0 text-forest transition-transform group-hover:rotate-45" />
                    <span className="sr-only">: {t.v2.casesIndex.open}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
        {buttons.map((action) => {
          if (action.kind === "page" || action.kind === "go") {
            const href = bethActionHref(action, pathname);
            const label = action.kind === "page" ? pageLabel(action.page) : sectionLabel(action.section);
            return (
              <button
                key={href}
                type="button"
                onClick={() => {
                  cancelAutoNav();
                  goTo(action);
                }}
                className={cn(pill, "self-start bg-white text-ink ring-1 ring-ink/10 hover:bg-ink hover:text-white")}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime text-ink [--arrow-size:2rem]">
                  <StoryArrow direction={href.startsWith(`${pathname}#`) ? "down" : "out"} />
                </span>
                {label}
              </button>
            );
          }
          if (action.kind === "quote") {
            return (
              <button
                key="quote"
                type="button"
                onClick={() => {
                  cancelAutoNav();
                  applyQuote(action.quote);
                }}
                className={cn(pill, "self-start bg-ink text-white hover:bg-forest")}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime text-ink">
                  <Calculator aria-hidden className="h-4 w-4" />
                </span>
                {t.beth.actions.quote}
              </button>
            );
          }
          return (
            <a
              key="whatsapp"
              href={`https://wa.me/${STUDIO_FACTS.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => {
                // La medición automática de enlaces salientes puede leer el href.
                // Adjuntar únicamente la propuesta al abrir WhatsApp.
                event.preventDefault();
                cancelAutoNav();
                trackEvent("beth_action", { action: "whatsapp" });
                window.open(whatsappHref(), "_blank", "noopener,noreferrer");
              }}
              className={cn(pill, "self-start bg-lime text-ink hover:bg-white hover:ring-1 hover:ring-ink/10")}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-lime">
                <FaWhatsapp aria-hidden className="h-4 w-4" />
              </span>
              {t.beth.actions.whatsapp}
            </a>
          );
        })}
      </div>
    );
  }

  const [readyLabel, localLabel, privacyHint] = chatNotice[locale];
  const statusText = loading
    ? t.beth.thinking
    : mood === "Offline"
      ? t.beth.offline
      : guideMode || retryText
        ? localLabel
        : readyLabel;

  const [privacyLabel, clearLabel, confirmClear] = chatPrivacy[locale];
  const privacyControl = messages.length === 1
    ? <a href="/privacidad#proteccion" rel="noopener noreferrer" target="_blank"
        title={privacyLabel} aria-label={privacyLabel}
        className="ml-auto grid size-11 shrink-0 place-items-center rounded-full text-cream/80 hover:bg-white/10">
        <ShieldCheck size={19} aria-hidden />
      </a>
    : <button type="button" disabled={loading} aria-label={clearLabel} title={clearLabel}
        className="ml-auto grid size-11 shrink-0 place-items-center rounded-full text-cream/80 hover:bg-white/10 disabled:opacity-40"
        onClick={() => {
          cancelAutoNav();
          if (!window.confirm(confirmClear)) return;
          try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* almacenamiento bloqueado */ }
          setMessages([{ role: "assistant", content: greeting }]);
          setInput("");
          setRetryText(null);
          setMood("Normal");
          inputRef.current?.focus({ preventScroll: true });
        }}>
        <Trash2 size={18} aria-hidden />
      </button>;

  // El contenido del chat (cabecera, conversación y caja de texto), igual en
  // el diálogo flotante y en el chat incrustado de /beth.
  const panelClassName = "beth-panel flex min-w-0 flex-col overflow-hidden bg-ink font-sans text-cream outline-none";
  const panelBody = (inline: boolean) => (
    <>
            {inline ? (
              <div className="flex shrink-0 items-center gap-2 pl-5 pr-2 py-1 font-mono text-xs font-medium uppercase tracking-wide text-cream">
                <span id="beth-chat-title" className="sr-only">{t.beth.name}</span>
                <span aria-hidden className={cn("size-2 rounded-full", mood === "Offline" ? "bg-white/40" : "bg-lime")} />
                {statusText}
                {privacyControl}
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-2 px-4 pb-3 pt-[max(0.875rem,env(safe-area-inset-top))] sm:px-5 sm:pt-4">
                <span className="relative size-12 shrink-0">
                  <span className="absolute inset-0 overflow-hidden rounded-full bg-ink ring-[3px] ring-lime">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={mood}
                        initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.85 }}
                        transition={{ duration: 0.22 }}
                        className="absolute inset-0"
                      >
                        <MoodAvatar mood={mood} sizes="48px" reducedMotion={!!reducedMotion} />
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "absolute bottom-0 right-0 size-3.5 rounded-full border-[3px] border-ink",
                      mood === "Offline" ? "bg-white/40" : "bg-lime"
                    )}
                  />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p id="beth-chat-title" className="beth-chat-name">
                    {t.beth.name}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-[0.8125rem] font-medium text-cream/75">
                    {loading && (
                      <span aria-hidden className="size-1.5 shrink-0 animate-pulse rounded-full bg-lime motion-reduce:animate-none" />
                    )}
                    {statusText}
                  </p>
                </div>
                {privacyControl}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    restoreChatFocus();
                  }}
                  aria-label={t.beth.close}
                  className="grid size-11 shrink-0 place-items-center rounded-full border border-cream/25 text-cream transition-colors hover:bg-cream hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* Conversación y respuestas de la guía. */}
            <div
              ref={scrollRef}
              data-clarity-mask="true"
              role="log"
              data-start={messages.length === 1}
              aria-label={t.beth.name}
              aria-live="polite"
              aria-relevant="additions"
              aria-busy={loading}
              className={cn(
                "mx-2.5 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain rounded-[1.35rem] bg-cream p-3 text-ink [overflow-wrap:anywhere] [scrollbar-width:thin] sm:mx-3 sm:p-3.5",
                !inline && "sm:max-h-[55dvh] sm:flex-auto"
              )}
            >
              {!inline && messages.length === 1 && (
                <motion.div
                  aria-hidden
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="my-auto flex min-h-0 max-h-56 flex-1 justify-center"
                >
                  <div className="relative aspect-square h-full">
                    <span className="absolute inset-x-[6%] bottom-0 aspect-square rounded-full bg-[#723bfa]" />
                    <Image
                      src="/img/beth/v2/cutout/normal.webp"
                      alt=""
                      fill
                      sizes="224px"
                      className="rounded-full object-contain"
                    />
                  </div>
                </motion.div>
              )}
              {messages.map((m, i) => {
                const className = cn(
                  "max-w-[86%] px-4 py-2.5 text-[0.9375rem] leading-relaxed [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 [&_li]:mt-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5",
                  m.role === "user"
                    ? "shrink-0 self-end rounded-[1.25rem] rounded-br-md bg-[#5524c5] text-white"
                    : "self-start rounded-[1.25rem] rounded-bl-md bg-white text-ink ring-1 ring-ink/[0.08]"
                );
                // User input is never trusted as HTML — only sanitized assistant
                // replies (see sanitizeHtml) go through dangerouslySetInnerHTML.
                if (m.role === "user") {
                  return (
                    <div key={i} className={className}>
                      {m.content}
                    </div>
                  );
                }
                return (
                  <div key={i} data-last-reply={i === messages.length - 1 ? "" : undefined} className="flex shrink-0 flex-col gap-2">
                    {m.content && (
                      <div className={className} dangerouslySetInnerHTML={{ __html: m.content }} />
                    )}
                    {m.actions?.length ? renderActions(m.actions) : null}
                  </div>
                );
              })}
              {loading && (
                <div className="flex items-center gap-2.5 self-start rounded-[1.35rem] rounded-bl-md bg-white px-4 py-3 text-sm font-medium text-ink/60">
                  <span aria-hidden className="flex gap-1">
                    {[0, 160, 320].map((ms) => (
                      <span
                        key={ms}
                        style={{ animationDelay: `${ms}ms` }}
                        className="size-1.5 animate-bounce rounded-full bg-forest motion-reduce:animate-none"
                      />
                    ))}
                  </span>
                  {t.beth.typing}
                </div>
              )}
              {retryText && !loading && (
                <button
                  type="button"
                  onClick={() => send(retryText, true)}
                  className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-ink/10 transition-colors hover:bg-ink hover:text-white"
                >
                  <RotateCcw aria-hidden className="h-4 w-4" />
                  {t.beth.retry}
                </button>
              )}
              {messages.length <= 1 && (
                <div className="beth-suggestions mt-auto flex shrink-0 flex-col items-end gap-2 pt-2">
                  <p className="pr-2 font-mono text-xs font-medium uppercase tracking-wide text-ink/65">{t.bethSection.quickLabel}</p>
                  {[...t.beth.quick, locale === "es" ? "¿Qué puedo hacer con $2,500 MXN?" : t.v2.beth.chips[0]].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="group inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-white py-2 pl-4 pr-2 text-left text-sm font-semibold text-ink ring-1 ring-ink/10 transition-colors hover:bg-ink hover:text-white"
                    >
                      {q}
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-lime text-ink [--arrow-size:1.75rem]">
                        <StoryArrow direction="next" />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {pendingRoute && (
              <RouteNotice key={pendingRoute} label={pendingRoute} copy={t.notFound} cancel={cancelAutoNav} />
            )}

            <p id="beth-privacy-hint" className="shrink-0 px-4 pt-2 text-xs leading-snug text-cream/85">
              {privacyHint}{" "}
              {messages.length > 1 && <a href="/privacidad#proteccion" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                {privacyLabel}
              </a>}
            </p>
            {/* Caja de texto en píldora + botón redondo lima. */}
            <form
              data-clarity-mask="true"
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex shrink-0 items-center gap-2 px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-3 sm:pb-3"
            >
              <label htmlFor="beth-message" className="sr-only">
                {t.beth.placeholder}
              </label>
              <input
                ref={inputRef}
                id="beth-message"
                aria-describedby="beth-privacy-hint"
                autoComplete="off"
                name="message"
                value={input}
                maxLength={MAX_QUESTION}
                onChange={(e) => {
                  cancelAutoNav();
                  setInput(e.target.value);
                }}
                placeholder={t.beth.placeholder}
                enterKeyHint="send"
                className="h-12 min-w-0 flex-1 rounded-full border border-cream/25 bg-cream/10 px-4 text-base text-cream outline-none transition-colors placeholder:text-cream/70 focus-visible:border-lime sm:text-[0.9375rem]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label={t.beth.send}
                className="grid size-12 shrink-0 place-items-center rounded-full bg-lime text-ink shadow-[0_10px_20px_-12px_hsl(var(--ink)/0.5)] transition-[transform,opacity] duration-200 hover:-rotate-12 active:scale-95 disabled:bg-cream/15 disabled:text-cream/70 disabled:hover:rotate-0"
              >
                <Send aria-hidden className="h-[1.1rem] w-[1.1rem]" />
              </button>
            </form>
    </>
  );

  return (
    <>
      {/* Hoja de pantalla completa en móvil; hoja flotante redondeada desde sm. */}
      <AnimatePresence onExitComplete={finishClosing}>
        {open && !inlineHost && (
          <motion.div
            ref={panelRef}
            id="beth-chat-panel"
            initial={reducedMotion ? false : { x: dockLeft ? "-110%" : "110%" }}
            animate={{ x: 0 }}
            exit={{
              x: reducedMotion ? 0 : dockLeft ? "-110%" : "110%",
              transition: { duration: reducedMotion ? 0 : .22, ease: [.55, 0, .85, .4] },
            }}
            transition={{ duration: reducedMotion ? 0 : .34, ease: [.2, .78, .2, 1] }}
            style={
              viewportBox
                ? { top: viewportBox.top, height: viewportBox.height, bottom: "auto" }
                : undefined
            }
            className={cn(
              panelClassName,
              "fixed inset-0 z-[130] h-[100dvh] w-full sm:inset-auto sm:bottom-[calc(var(--fab-edge)+var(--fab-size)+var(--fab-gap))] sm:h-[min(42rem,calc(100dvh-7rem-env(safe-area-inset-bottom)))] sm:w-[min(92vw,24.5rem)] sm:rounded-[2rem] sm:shadow-[0_40px_80px_-30px_hsl(var(--ink)/0.55)] sm:ring-1 sm:ring-cream/20",
              // A la izquierda mientras el resumen de pago está a la vista (en
              // md y lg el resumen es ancho: un poco más angosto para no
              // rozar la columna de los botones).
              dockLeft
                ? "sm:left-6 sm:origin-bottom-left md:w-[min(44vw,22rem)] xl:w-[min(92vw,24.5rem)]"
                : "sm:right-6 sm:origin-bottom-right"
            )}
            role="dialog"
            aria-modal={isPhone ? true : undefined}
            aria-labelledby="beth-chat-title"
            tabIndex={-1}
          >
            {panelBody(false)}
          </motion.div>
        )}
      </AnimatePresence>

      {inlineHost &&
        createPortal(
          <div
            id="beth-chat-panel"
            role="region"
            aria-labelledby="beth-chat-title"
            className={cn(panelClassName, "absolute inset-0 rounded-[inherit]")}
          >
            {panelBody(true)}
          </div>,
          inlineHost
        )}

      {/* Burbuja proactiva: saluda una vez; tocarla abre el chat. */}
      <AnimatePresence>
        {teaserShown && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "100% 100%" }}
            className="fixed bottom-[calc(var(--fab-edge)+var(--fab-size)+var(--fab-gap))] right-3 z-[120] max-w-[15rem] sm:right-6 sm:w-[min(17.5rem,calc(100vw-1.5rem))] sm:max-w-none"
          >
            {/* En teléfono es una píldora compacta de una frase; desde sm, la tarjeta completa. */}
            <div className="relative flex items-center gap-2.5 rounded-[1.4rem] rounded-br-md bg-white py-2 pl-2 pr-11 text-ink shadow-float ring-1 ring-ink/[0.06] sm:items-start sm:gap-3 sm:rounded-[1.5rem] sm:rounded-br-md sm:p-3 sm:pr-11">
              <span aria-hidden className="relative size-9 shrink-0 overflow-hidden rounded-full bg-ink ring-2 ring-lime sm:size-10">
                <Image src={MOOD_IMG.Normal} alt="" fill sizes="40px" unoptimized className="object-cover" />
              </span>
              <button
                type="button"
                onClick={openChat}
                className="min-w-0 flex-1 rounded-lg text-left text-sm font-semibold leading-snug sm:pt-0.5 sm:font-medium"
              >
                <span className="block text-xs font-bold text-ink/70 max-sm:sr-only">{t.beth.name}</span>
                {t.beth.teaser}
              </button>
              <button
                type="button"
                onClick={() => setTeaser(false)}
                aria-label={t.beth.close}
                className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink/60 transition-colors hover:text-ink sm:top-0.5 sm:translate-y-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Acceso compacto. La etiqueta solo aparece en escritorio. */}
      <div
        className="fab-slot fab-slot-beth fixed bottom-[var(--fab-edge)] right-3 z-[120] sm:right-6"
        data-hidden={hideFab}
      >
        <button
          ref={fabRef}
          type="button"
          onClick={openChat}
          aria-label={open ? t.beth.close : t.beth.open}
          aria-controls={open || inlineHost ? "beth-chat-panel" : undefined}
          aria-expanded={open}
          aria-hidden={hideFab}
          tabIndex={hideFab ? -1 : 0}
          className={cn(
            "fab group/beth justify-start border px-[5px] text-left font-sans",
            open ? "border-ink/15 bg-lime text-ink" : "border-cream/20 bg-ink text-cream"
          )}
        >
          <GestureIcon gesture="beth" className="relative size-10 shrink-0 sm:size-11">
            <span className="relative block size-10 overflow-hidden rounded-full bg-ink ring-2 ring-lime sm:size-11">
              <Image src={MOOD_IMG.Normal} alt="" fill sizes="44px" priority unoptimized className="object-cover" />
            </span>
            <span
              className={cn(
                "absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border-2 border-ink bg-lime text-ink lg:-bottom-0.5 lg:-right-0.5 lg:size-3.5",
                mood === "Offline" && "bg-cream"
              )}
            >
              <MessageCircle aria-hidden className="size-3.5 lg:hidden" strokeWidth={2.5} />
            </span>
          </GestureIcon>
          <span
            className={cn(
              "hidden min-w-0 pr-2.5 leading-tight",
              !configuratorInView && "lg:group-hover/beth:block lg:group-focus-visible/beth:block"
            )}
          >
            <span className="fab-label flex items-center gap-1.5 font-display tracking-tight">
              {t.beth.name}
              {open ? (
                <X aria-hidden className="h-3.5 w-3.5" />
              ) : (
                <MessageCircle aria-hidden className="h-3.5 w-3.5" />
              )}
            </span>
            <span className="mt-1 block whitespace-nowrap text-xs font-medium opacity-75">
              {statusText}
            </span>
          </span>
        </button>
      </div>
    </>
  );
}
