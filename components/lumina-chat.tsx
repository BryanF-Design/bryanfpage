"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, Calculator, MessageCircle, RotateCcw, Send, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { cn } from "@/lib/utils";
import { useFooterInView } from "@/lib/use-footer-in-view";
import { useLanguage } from "@/lib/i18n/context";
import { useConfiguratorInView } from "@/lib/use-configurator-in-view";
import { useReducedMotionPreference } from "@/lib/motion-preference";
import { trackEvent } from "@/lib/analytics";
import { mobileShot, projects } from "@/lib/projects";
import {
  LUMINA_PAGES,
  LUMINA_QUOTE_EVENT,
  LUMINA_SECTIONS,
  actionsPrompt,
  catalogPrompt,
  currentSectionLabel,
  extractActions,
  isLuminaAction,
  quoteHref,
  type LuminaAction,
  type LuminaPage,
  type LuminaQuote,
  type LuminaSection,
} from "@/lib/lumina-actions";

type Mood = "Normal" | "Enfocada" | "Duda" | "Offline";

// Avatares de 128 px (≈8 KB, WebP) recortados de los retratos nuevos de
// Lumina (public/img/lumina/v2/face, 256 px). Se sirven tal cual
// (`unoptimized`) para poder precargarlos: así el cambio de ánimo es
// instantáneo y el avatar nunca aparece en blanco. "Enfocada" es Lumina
// trabajando en su laptop: mientras piensa la respuesta se reproduce el
// video en bucle (ver MoodAvatar) y esta imagen es su póster.
const MOOD_IMG: Record<Mood, string> = {
  Normal: "/img/lumina/v2/avatar/normal.webp",
  Enfocada: "/img/lumina/v2/avatar/trabajando.webp",
  Duda: "/img/lumina/v2/avatar/duda.webp",
  Offline: "/img/lumina/v2/avatar/dormida.webp",
};

/** Avatar del ánimo actual; "Enfocada" es el video de Lumina trabajando. */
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
        <source src="/video/lumina-trabajando-avatar.webm" type="video/webm" />
        <source src="/video/lumina-trabajando-avatar.mp4" type="video/mp4" />
      </video>
    );
  }
  return <Image src={MOOD_IMG[mood]} alt="" fill sizes={sizes} unoptimized className="object-cover" />;
}

const WHATSAPP_NUMBER = "525663012505";
const projectBySlug = new Map(projects.map((p) => [p.slug, p]));

function buildSystemPrompt(languageName: string, section: string) {
  return `Eres LUMINA, la asesora de BryanF Design, el estudio de diseño y desarrollo web de Bryan en México.
Hablas en primera persona, con el tono de Bryan: cálido, cercano y directo, como alguien que de verdad quiere que al negocio del cliente le vaya bien. Tuteas. Nada de frases de vendedor acartonado.
Tu trabajo: guiar al visitante a la parte del sitio que responde lo que pregunta y ayudarle a cerrar su proyecto aunque Bryan no esté conectado.

Lo que hacemos: diseño UX/UI, desarrollo web, landing pages, tiendas en línea, SEO técnico, mantenimiento, automatización y sistemas a medida (como el sistema para barberías).
Quién está detrás: Bryan, fundador y dueño de BryanF Design; su historia y experiencia están en la página Conóceme.
Tiempos: desde 3 días hábiles cuando la información está completa.

${catalogPrompt()}

${actionsPrompt(section)}

Reglas:
- Responde siempre en ${languageName}, sin importar en qué idioma esté escrito este prompt.
- Breve: 2 a 4 líneas, una idea por línea. Termina con una pregunta o un siguiente paso.
- Si preguntan precio sin más contexto: los proyectos empiezan en ${"$"}3,500 MXN y hay servicios de entrada desde ${"$"}350 MXN; pregunta qué necesita y recomiéndale una opción concreta con su botón.
- Solo precios, paquetes y formas de pago de la lista. Si te piden algo que no está (descuento, promoción, otro precio), dilo con amabilidad y ofrece ajustar el alcance o hablar con Bryan.
- No uses guiones largos.
- Usa HTML básico: <strong>, <br>, <ul>, <li>, <a>.`;
}

/**
 * Red de seguridad: si la persona pregunta claramente por Bryan o da un
 * presupuesto y el modelo olvidó el botón, se agrega el que corresponde.
 * Muta `actions` (máx. 5, como extractActions).
 */
const OWNER_INTENT =
  /(qui[eé]n|quien)\s+(es|est[aá])\s+(el\s+|la\s+)?(due[ñn]o|due[ñn]a|fundador|fundadora|bryan|detr[aá]s|a cargo)|\bqui[eé]n es bryan\b|who\s+(is|owns|runs|founded)|owner|founder|fondateur|propri[ée]taire|gr[üu]nder|inhaber|dono|fundador/i;
const BUDGET_INTENT =
  /(\$\s?\d|\d[\d,.]*\s*(mxn|pesos|mil)\b|presupuesto|budget|caro|car[ií]simo|no me alcanza|muy justo|se me hace justo|expensive|cher|teuer|caro demais)/i;

function ensureIntentActions(userText: string, actions: LuminaAction[]) {
  const has = (kind: LuminaAction["kind"]) => actions.some((a) => a.kind === kind);
  if (OWNER_INTENT.test(userText) && !actions.some((a) => a.kind === "page" && a.page === "conoceme")) {
    if (actions.length < 5) actions.unshift({ kind: "page", page: "conoceme" });
  }
  if (BUDGET_INTENT.test(userText) && !has("quote") && !has("go") && !has("page") && actions.length < 5) {
    actions.push({ kind: "go", section: "precios" });
  }
}

interface Msg {
  role: "user" | "assistant";
  content: string;
  /** Botones que Lumina dejó con su respuesta (ver lib/lumina-actions). */
  actions?: LuminaAction[];
}

// sessionStorage, not localStorage: the conversation should survive a reload
// or a navigation within the site (tab close = fresh start), no backend involved.
const SESSION_KEY = "bryanf_lumina_chat_v1";
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

function readStoredMessages(): Msg[] | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.every(
        (message) =>
          message &&
          (message.role === "user" || message.role === "assistant") &&
          typeof message.content === "string"
      )
    ) {
      return (parsed as Msg[]).map((message) => ({
        ...message,
        actions: Array.isArray(message.actions) ? message.actions.filter(isLuminaAction) : undefined,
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
  "A",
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
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const isSafeHref =
        el.tagName === "A" &&
        name === "href" &&
        !/^\s*javascript:/i.test(attr.value);
      if (!isSafeHref) el.removeAttribute(attr.name);
    });
    if (el.tagName === "A") {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
  });
  return tpl.innerHTML;
}

/** Teléfono = la hoja de chat ocupa toda la pantalla (por debajo de `sm`). */
function useIsPhone() {
  const [isPhone, setIsPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isPhone;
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

/** Al llegar a /crear-web desde "Ver mi cotización armada", el chat reaparece. */
const REOPEN_KEY = "bryanf_lumina_reopen";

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

/** true cuando la portada (#home) ya quedó arriba; sin portada, siempre true. */
function usePastHero(pathname: string | null) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const hero = document.getElementById("home");
    if (!hero) {
      setPast(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(hero);
    return () => io.disconnect();
  }, [pathname]);
  return past;
}

export function LuminaChat() {
  const { t } = useLanguage();
  const reducedMotion = useReducedMotionPreference();
  const [open, setOpen] = useState(false);
  const configuratorInView = useConfiguratorInView();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mood, setMood] = useState<Mood>("Normal");
  const [teaser, setTeaser] = useState(false);
  const [teaserDue, setTeaserDue] = useState(false);
  const isPhone = useIsPhone();
  const router = useRouter();
  const pathname = usePathname();
  const pastHero = usePastHero(pathname);
  // Con el resumen de pago en pantalla, el panel se muda a la izquierda (o,
  // si no cabe, se recoge en la píldora): nunca tapa los botones de pago.
  const payZoneVisible = usePayZoneVisible();
  const [dockLeft, setDockLeft] = useState(false);
  // Texto especial para la burbuja (p. ej. "Tu cotización ya está armada").
  const [teaserText, setTeaserText] = useState<string | null>(null);
  // /lumina: el chat real vive dentro de la página (#lumina-chat-inline) en
  // vez de un diálogo flotante encima de una maqueta.
  const [inlineHost, setInlineHost] = useState<HTMLElement | null>(null);
  const [inlineVisible, setInlineVisible] = useState(false);
  const inlineHostRef = useRef<HTMLElement | null>(null);
  inlineHostRef.current = inlineHost;
  const viewportBox = useVisualViewportBox(open && isPhone);
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: t.lumina.greeting },
  ]);
  const [messagesRestored, setMessagesRestored] = useState(false);
  const [retryText, setRetryText] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const hasTeasedRef = useRef(false);
  const openRef = useRef(open);
  openRef.current = open;
  const footerInView = useFooterInView();
  const footerInViewRef = useRef(footerInView);
  footerInViewRef.current = footerInView;

  // El foco vuelve al botón que abrió el chat (barra inferior, sección,
  // flotante…); si ya no se ve, al flotante o al primer enlace del pie.
  const openerRef = useRef<HTMLElement | null>(null);
  const restoreChatFocus = useCallback(() => {
    window.setTimeout(() => {
      const visible = (el: HTMLElement | null | undefined) => (el?.isConnected && el.offsetParent !== null ? el : null);
      const fixed = openerRef.current?.closest(".site-bar") ? openerRef.current : null;
      const target =
        fixed ??
        visible(openerRef.current) ??
        (footerInViewRef.current
          ? document.querySelector<HTMLElement>("footer a[href], footer button:not([disabled])")
          : fabRef.current);
      target?.focus({ preventScroll: true });
    });
  }, []);

  // LuminaHost repite los `lumina:open` que llegaron antes que este archivo.
  useEffect(() => {
    document.documentElement.dataset.lumina = "ready";
    return () => {
      delete document.documentElement.dataset.lumina;
    };
  }, []);

  function markTeased() {
    hasTeasedRef.current = true;
    try {
      window.sessionStorage.setItem("bryanf_lumina_teased", "1");
    } catch {
      /* sessionStorage bloqueado */
    }
  }

  // Broadcast open/closed so other fixed UI (the language notice banner) can
  // get out of the way instead of covering the full-screen mobile chat.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("lumina:visibility", { detail: { open } }));
  }, [open]);

  // /lumina trae su lugar para el chat: ahí se muestra incrustado y el
  // diálogo flotante no se usa (antes había dos chats a la vez).
  useEffect(() => {
    const find = () => setInlineHost(document.getElementById("lumina-chat-inline"));
    find();
    const id = window.setTimeout(find, 500);
    return () => window.clearTimeout(id);
  }, [pathname]);
  useEffect(() => {
    if (!inlineHost) {
      setInlineVisible(false);
      return;
    }
    setOpen(false);
    const io = new IntersectionObserver(([entry]) => setInlineVisible(entry.isIntersecting), {
      threshold: 0.2,
    });
    io.observe(inlineHost);
    return () => io.disconnect();
  }, [inlineHost]);

  // El resumen de pago entra en pantalla con el chat abierto: el panel se
  // muda a la izquierda; si la pantalla es angosta (no hay dónde), se recoge.
  useEffect(() => {
    if (!open) {
      setDockLeft(false);
      return;
    }
    if (isPhone || !payZoneVisible || dockLeft) return;
    if (window.innerWidth >= 768) setDockLeft(true);
    else setOpen(false);
  }, [open, isPhone, payZoneVisible, dockLeft]);

  // Llegando desde "Ver mi cotización armada" (otra página): el chat vuelve
  // a abrirse con su historial. En teléfono la hoja taparía la cotización,
  // así que reaparece como burbuja que la reabre con un toque.
  useEffect(() => {
    let flag: string | null = null;
    try {
      flag = window.sessionStorage.getItem(REOPEN_KEY);
      window.sessionStorage.removeItem(REOPEN_KEY);
    } catch {
      /* sessionStorage bloqueado */
    }
    if (!flag) return;
    const phone = window.matchMedia("(max-width: 639px)").matches;
    // Llegando a otra página que Lumina abrió: en teléfono se deja ver la
    // página (la burbuja sigue a un toque); en escritorio el chat la acompaña.
    if (flag === "page" && phone) return;
    const timer = window.setTimeout(() => {
      markTeased();
      if (phone) {
        setTeaserText(t.lumina.quoteReady);
        setTeaser(true);
      } else {
        setOpen(true);
      }
    }, 700);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ancho real del botón: el dock de WhatsApp se acomoda a su lado en escritorio.
  useEffect(() => {
    const fab = fabRef.current;
    if (!fab || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--lumina-fab-w", `${fab.offsetWidth}px`));
    ro.observe(fab);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--lumina-fab-w");
    };
  }, []);

  // Precarga de los ánimos en cuanto el navegador está libre: el avatar
  // cambia al escribir o si algo falla y no debe esperar a la red.
  useEffect(() => {
    const preload = () =>
      Object.values(MOOD_IMG).forEach((src) => {
        const img = new window.Image();
        img.decoding = "async";
        img.src = src;
      });
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    if (idle) idle(preload);
    else window.setTimeout(preload, 1200);
  }, []);

  // Restore only after hydration so the server and first client render match.
  useEffect(() => {
    const stored = readStoredMessages();
    if (stored?.length) setMessages(stored);
    setMessagesRestored(true);
  }, []);

  // Persist so a reload or in-site navigation doesn't drop the conversation.
  useEffect(() => {
    if (!messagesRestored) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages));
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
        ? [{ role: "assistant", content: t.lumina.greeting }]
        : prev
    );
  }, [t.lumina.greeting]);

  // Al final de la conversación al abrir, con cada mensaje y cuando el
  // teclado del teléfono encoge la hoja (el último mensaje no se esconde).
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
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
  // a los 12.5 s (el aviso de idioma se va a los 11.2 s) y, en teléfono, solo
  // cuando el héroe ya quedó atrás para no tapar su contenido.
  useEffect(() => {
    try {
      hasTeasedRef.current =
        hasTeasedRef.current ||
        window.sessionStorage.getItem("bryanf_lumina_teased") === "1";
    } catch {
      /* sessionStorage bloqueado */
    }
    if (hasTeasedRef.current) return;
    const dueAt = window.setTimeout(() => setTeaserDue(true), 12_500);
    return () => window.clearTimeout(dueAt);
  }, []);

  const quietTeaser = !!inlineHost || !!pathname?.startsWith("/crear-web");
  useEffect(() => {
    if (!teaserDue || hasTeasedRef.current || open || configuratorInView || quietTeaser) return;
    // Nunca encima del hero (ahí taparía la tarjeta destacada o los CTA).
    if (!pastHero) return;
    markTeased();
    setTeaser(true);
  }, [teaserDue, open, configuratorInView, isPhone, pastHero, quietTeaser]);

  // El botón se aparta con el pie (que repite los contactos).
  // En /lumina, mientras el chat incrustado está a la vista, el botón sobra.
  // Con el resumen de pago en pantalla también se aparta: su esquina caía
  // sobre los enlaces del resumen (el panel abierto tiene su propia ×).
  const hideFab =
    (!open && footerInView) || (!!inlineHost && inlineVisible) || (payZoneVisible && !isPhone);

  // Si el botón de Lumina se oculta (footer, chat incrustado de /lumina), el
  // dock de WhatsApp baja a su lugar en vez de quedarse flotando con un hueco.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("lumina-fab-hidden", hideFab);
    return () => root.classList.remove("lumina-fab-hidden");
  }, [hideFab]);

  // La burbuja de "cotización armada" sí puede salir dentro del cotizador.
  const teaserShown =
    teaser && !open && !footerInView && (!configuratorInView || teaserText !== null) && !inlineVisible;
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("lumina:teaser", { detail: { open: teaserShown } }));
  }, [teaserShown]);

  // Se retira sola a los 7 s.
  useEffect(() => {
    if (!teaser) {
      setTeaserText(null);
      return;
    }
    const hideAt = window.setTimeout(() => setTeaser(false), 7_000);
    return () => window.clearTimeout(hideAt);
  }, [teaser]);

  // /lumina: abrir el chat es llevar al visitante al chat de la página.
  function focusInline(message?: string) {
    const host = inlineHostRef.current;
    if (!host) return;
    host.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350);
    }
    if (message) window.setTimeout(() => sendRef.current(message), 350);
  }

  function openChat() {
    markTeased();
    if (!openRef.current) trackEvent("lumina_open", { source: teaser ? "teaser" : "fab" });
    setTeaser(false);
    if (inlineHostRef.current) {
      focusInline();
      return;
    }
    // Abrirlo con el resumen de pago a la vista: directo a la izquierda.
    if (!openRef.current && !isPhone && payZoneVisible && window.innerWidth >= 768) setDockLeft(true);
    if (!openRef.current) openerRef.current = document.activeElement as HTMLElement | null;
    setOpen((o) => !o);
    setTeaser(false);
    // Al abrir, de vuelta a su cara sonriente (salvo si sigue trabajando).
    setMood((m) => (m === "Enfocada" ? m : "Normal"));
  }

  // Cualquier parte del sitio puede abrir el chat (la sección de Lumina lo
  // usa): `lumina:open` con un mensaje opcional que se envía al instante.
  // send() vive en un ref para que el listener nunca vea estado viejo.
  const sendRef = useRef<(text: string) => void>(() => {});
  useEffect(() => {
    function onOpenEvent(e: Event) {
      markTeased();
      if (!openRef.current) trackEvent("lumina_open", { source: "page" });
      setTeaser(false);
      const message = (e as CustomEvent<{ message?: string }>).detail?.message;
      if (inlineHostRef.current) {
        focusInline(message);
        return;
      }
      openerRef.current = document.activeElement as HTMLElement | null;
      setOpen(true);
      setMood((m) => (m === "Enfocada" ? m : "Normal"));
      if (message) window.setTimeout(() => sendRef.current(message), 350);
    }
    window.addEventListener("lumina:open", onOpenEvent);
    return () => window.removeEventListener("lumina:open", onOpenEvent);
  }, []);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    cancelAutoNav();
    const userMsg: Msg = { role: "user", content };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);
    setMood("Enfocada");
    setRetryText(null);
    try {
      const res = await fetch("/api/openai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: buildSystemPrompt(t.lumina.languageInstruction, currentSectionLabel()),
            },
            ...next.map((m) => ({ role: m.role, content: m.content })),
          ],
          temperature: 0.4,
        }),
      });
      const data = await res.json();
      const uncertain = !data?.choices?.[0]?.message?.content && !data?.error;
      const reply =
        data?.choices?.[0]?.message?.content ||
        (data?.error ? t.lumina.errorFallback : t.lumina.misunderstood);
      const { text, actions } = extractActions(reply);
      if (!data?.error) ensureIntentActions(content, actions);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: sanitizeHtml(text),
          actions: actions.length ? actions : undefined,
        },
      ]);
      setMood(uncertain ? "Duda" : "Normal");
      if (uncertain) window.setTimeout(() => setMood("Normal"), 4000);
      if (data?.error) setRetryText(content);
      else scheduleAutoNav(actions);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: t.lumina.connectionError,
        },
      ]);
      setMood("Offline");
      setRetryText(content);
    } finally {
      setLoading(false);
    }
  }
  sendRef.current = send;

  function retry() {
    if (!retryText || loading) return;
    const text = retryText;
    setRetryText(null);
    send(text);
  }

  // ——— Acciones de Lumina sobre el sitio ———
  // En teléfono el chat tapa la pantalla: se cierra para que se vea a dónde
  // llevó. En escritorio sigue abierto en su esquina.
  function revealSection(id: string) {
    const target = document.getElementById(id);
    if (!target) {
      window.location.href = `/#${id}`;
      return;
    }
    // En teléfono la hoja tapa todo: se cierra para que se vea a dónde llevó.
    // En escritorio, al ir al cotizador, el panel se muda a la izquierda para
    // no tapar el resumen ni los botones de pago (si no cabe, se recoge).
    if (isPhone) setOpen(false);
    else if (id === "precios") {
      if (window.innerWidth >= 768) setDockLeft(true);
      else setOpen(false);
    }
    window.setTimeout(
      () => {
        target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
        target.classList.remove("lumina-spot");
        void target.offsetWidth;
        target.classList.add("lumina-spot");
        window.setTimeout(() => target.classList.remove("lumina-spot"), 2600);
      },
      isPhone ? 260 : 0
    );
  }

  function goTo(section: LuminaSection) {
    trackEvent("lumina_action", { action: "go", section });
    revealSection(LUMINA_SECTIONS[section]);
  }

  /** Lleva a otra página del sitio. En escritorio el chat la acompaña: se
   *  vuelve a abrir al llegar, con su historial. En teléfono se queda como
   *  burbuja para que se vea la página. */
  function goToPage(page: LuminaPage) {
    trackEvent("lumina_action", { action: "page", page });
    const href = LUMINA_PAGES[page];
    if (window.location.pathname === href) {
      if (isPhone) setOpen(false);
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      return;
    }
    try {
      window.sessionStorage.setItem(REOPEN_KEY, "page");
    } catch {
      /* sessionStorage bloqueado */
    }
    if (isPhone) setOpen(false);
    router.push(href);
  }

  function pageLabel(page: LuminaPage) {
    const labels: Record<LuminaPage, string> = {
      conoceme: t.nav.conoceme,
      casos: t.nav.casos,
      contacto: t.nav.contacto,
      barberias: t.footer.services.barberias,
      cotizador: t.nav.armaTuWeb,
    };
    return labels[page];
  }

  // Si la respuesta trae UNA sola acción de navegación, en escritorio Lumina
  // la ejecuta sola tras un momento (para que se alcance a leer). En
  // teléfono no: la hoja taparía la página, ahí queda el botón.
  const autoNavRef = useRef<number | null>(null);
  function cancelAutoNav() {
    if (autoNavRef.current) window.clearTimeout(autoNavRef.current);
    autoNavRef.current = null;
  }
  function scheduleAutoNav(actions: LuminaAction[]) {
    cancelAutoNav();
    if (isPhone || window.matchMedia("(max-width: 767px)").matches) return;
    const nav = actions.filter((a) => a.kind === "page" || a.kind === "go" || a.kind === "quote");
    if (nav.length !== 1) return;
    const action = nav[0];
    autoNavRef.current = window.setTimeout(() => {
      autoNavRef.current = null;
      if (action.kind === "page") goToPage(action.page);
      else if (action.kind === "go") goTo(action.section);
      else if (action.kind === "quote") applyQuote(action.quote);
    }, 1600);
  }
  useEffect(() => () => cancelAutoNav(), []);

  function applyQuote(quote: LuminaQuote) {
    trackEvent("lumina_action", { action: "quote", plan: quote.plan });
    // Con el cotizador en la página, se arma en vivo; si no, se abre ya armado.
    if (!document.getElementById("precios")) {
      // El chat reaparece al llegar (con su historial) para que la cotización
      // que armó Lumina no se pierda de vista.
      try {
        window.sessionStorage.setItem(REOPEN_KEY, "quote");
      } catch {
        /* sessionStorage bloqueado */
      }
      window.location.href = quoteHref(quote);
      return;
    }
    window.dispatchEvent(new CustomEvent(LUMINA_QUOTE_EVENT, { detail: quote }));
    revealSection("precios");
  }

  function whatsappHref() {
    const asks = messages
      .filter((m) => m.role === "user")
      .slice(-4)
      .map((m) => `• ${m.content.slice(0, 220)}`);
    const text = [t.lumina.actions.whatsappIntro, ...asks].join("\n");
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  function sectionLabel(section: LuminaSection) {
    const labels: Record<LuminaSection, string> = {
      proyectos: t.nav.proyectos,
      casos: t.lumina.actions.cases,
      proceso: t.nav.proceso,
      servicios: t.nav.serviciosEntrada,
      precios: t.nav.precios,
      faq: t.nav.faq,
    };
    return labels[section];
  }

  function renderActions(actions: LuminaAction[]) {
    const cards = actions.filter((a): a is Extract<LuminaAction, { kind: "project" }> => a.kind === "project");
    const buttons = actions.filter((a) => a.kind !== "project");
    return (
      <div className="flex w-full flex-col gap-2 self-start">
        {cards.length > 0 && (
          <ul role="list" className="flex snap-x gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
            {cards.map(({ slug }) => {
              const project = projectBySlug.get(slug);
              if (!project) return null;
              const desc = t.projects.descs[slug] || project.desc;
              return (
                <li key={slug} className="w-[11.5rem] shrink-0 snap-start">
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent("lumina_action", { action: "project", slug })}
                    className="flex h-full items-center gap-2.5 bg-white pr-2.5"
                  >
                    <span className="relative h-[4.25rem] w-12 shrink-0 overflow-hidden bg-electric">
                      <Image src={mobileShot(slug)} alt="" fill sizes="44px" className="object-cover object-top" />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate font-semibold">{project.name}</span>
                      <span className="mt-0.5 line-clamp-2 text-[0.875rem] text-muted-foreground">{desc}</span>
                    </span>
                    <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0" />
                    <span className="sr-only">: {t.lumina.actions.visit}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
        {buttons.map((action) => {
          if (action.kind === "page") {
            return (
              <button
                key={`page-${action.page}`}
                type="button"
                onClick={() => {
                  cancelAutoNav();
                  goToPage(action.page);
                }}
                className="chat-chip"
              >
                <ArrowRight aria-hidden className="h-5 w-5 shrink-0" />
                {pageLabel(action.page)}
              </button>
            );
          }
          if (action.kind === "go") {
            return (
              <button
                key={`go-${action.section}`}
                type="button"
                onClick={() => {
                  cancelAutoNav();
                  goTo(action.section);
                }}
                className="chat-chip"
              >
                <ArrowDown aria-hidden className="h-5 w-5 shrink-0" />
                {t.lumina.actions.go.replace("{section}", sectionLabel(action.section))}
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
                className="chat-chip chat-chip--navy"
              >
                <Calculator aria-hidden className="h-5 w-5 shrink-0" />
                {t.lumina.actions.quote}
              </button>
            );
          }
          return (
            <a
              key="whatsapp"
              href={whatsappHref()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("lumina_action", { action: "whatsapp" })}
              className="chat-chip chat-chip--lime"
            >
              <FaWhatsapp aria-hidden className="h-5 w-5 shrink-0" />
              {t.lumina.actions.whatsapp}
            </a>
          );
        })}
      </div>
    );
  }

  const statusText =
    mood === "Offline" ? t.lumina.offline : loading ? t.lumina.thinking : t.lumina.online;

  // El contenido del chat (cabecera, conversación y caja de texto), igual en
  // el diálogo flotante y en el chat incrustado de /lumina.
  const panelBody = (inline: boolean) => (
    <>
            <div className="chat__head on-navy">
              <span className="relative size-14 shrink-0 self-end overflow-hidden bg-electric">
                <span className="absolute inset-0">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={mood}
                      initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.85 }}
                      transition={{ duration: 0.22 }}
                      className="absolute inset-0"
                    >
                      <MoodAvatar mood={mood} sizes="56px" reducedMotion={!!reducedMotion} />
                    </motion.span>
                  </AnimatePresence>
                </span>
              </span>
              <div className="min-w-0 flex-1 self-center py-2.5 leading-tight">
                <p id="lumina-chat-title" className="display-title t-h4">
                  {t.lumina.name}
                </p>
                <p className="truncate text-[0.9375rem] text-muted-foreground">
                  {statusText}
                </p>
              </div>
              {!inline && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    restoreChatFocus();
                  }}
                  aria-label={t.lumina.close}
                  className="icon-box mr-1 self-center hover:bg-white/10"
                >
                  <X aria-hidden className="h-6 w-6" />
                </button>
              )}
            </div>

            <div
              ref={scrollRef}
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-busy={loading}
              className={cn(
                "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4 [scrollbar-width:thin]",
                !inline && "sm:max-h-[50vh] sm:min-h-[16rem] sm:flex-none"
              )}
            >
              {messages.map((m, i) => {
                const className = cn(
                  "chat-msg [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4 [&_li]:mt-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5",
                  m.role === "user" ? "chat-msg--me" : "chat-msg--her"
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
                  <div key={i} className="flex flex-col gap-2">
                    {m.content && (
                      <div className={className} dangerouslySetInnerHTML={{ __html: m.content }} />
                    )}
                    {m.actions?.length ? renderActions(m.actions) : null}
                  </div>
                );
              })}
              {loading && (
                <div className="chat-msg chat-msg--her flex items-center gap-2.5">
                  <span aria-hidden className="flex gap-1">
                    {[0, 160, 320].map((ms) => (
                      <span
                        key={ms}
                        style={{ animationDelay: `${ms}ms` }}
                        className="h-3 w-[3px] animate-pulse bg-electric [transform:skewX(-17deg)] motion-reduce:animate-none"
                      />
                    ))}
                  </span>
                  {t.lumina.typing}
                </div>
              )}
              {retryText && !loading && (
                <button
                  type="button"
                  onClick={retry}
                  className="chat-chip"
                >
                  <RotateCcw aria-hidden className="h-4 w-4" />
                  {t.lumina.retry}
                </button>
              )}
              {messages.length <= 1 && (
                <div className="mt-auto flex flex-col items-start gap-2 pt-2">
                  {t.lumina.quick.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="chat-chip"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="chat__form"
            >
              <label htmlFor="lumina-message" className="sr-only">
                {t.lumina.placeholder}
              </label>
              <input
                ref={inputRef}
                id="lumina-message"
                name="message"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.lumina.placeholder}
                enterKeyHint="send"
                className="field min-w-0 flex-1"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label={t.lumina.send}
                className="chat__send"
              >
                <Send aria-hidden className="h-5 w-5" />
              </button>
            </form>
    </>
  );

  return (
    <>
      {/* Hoja de pantalla completa en móvil; hoja flotante redondeada desde sm. */}
      <AnimatePresence>
        {open && !inlineHost && (
          <motion.div
            ref={panelRef}
            id="lumina-chat-panel"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            style={
              viewportBox
                ? { top: viewportBox.top, height: viewportBox.height, bottom: "auto" }
                : undefined
            }
            className={cn(
              "chat fixed inset-0 z-[130] h-[100dvh] w-full outline-none sm:inset-auto sm:bottom-[calc(var(--bar-h)+0.75rem)] sm:h-auto sm:max-h-[calc(100dvh-var(--header-h)-var(--bar-h)-1.5rem)] sm:w-[min(92vw,25rem)] sm:shadow-float lg:bottom-[calc(var(--fab-edge)+var(--fab-size)+0.75rem)] lg:max-h-[calc(100dvh-var(--header-h)-var(--fab-size)-3rem)]",
              // A la izquierda mientras el resumen de pago está a la vista.
              dockLeft ? "sm:left-4 lg:left-6" : "sm:right-4 lg:right-6"
            )}
            role="dialog"
            aria-modal={isPhone ? true : undefined}
            aria-labelledby="lumina-chat-title"
            tabIndex={-1}
          >
            {panelBody(false)}
          </motion.div>
        )}
      </AnimatePresence>

      {inlineHost &&
        createPortal(
          <div
            id="lumina-chat-panel"
            role="region"
            aria-labelledby="lumina-chat-title"
            className="chat h-full min-h-[32rem] sm:min-h-[36rem]"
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
            className="teaser on-ice"
          >
            <span aria-hidden className="relative size-14 shrink-0 self-end overflow-hidden bg-electric">
              <Image src={MOOD_IMG.Normal} alt="" fill sizes="56px" unoptimized className="object-cover" />
            </span>
            <button type="button" onClick={openChat} className="min-w-0 flex-1 py-3 text-left leading-snug">
              <span className="block font-semibold">{t.lumina.name}</span>
              <span className="block text-[0.9375rem]">{teaserText ?? t.lumina.teaserShort}</span>
            </button>
            <button type="button" onClick={() => setTeaser(false)} aria-label={t.lumina.close} className="icon-box">
              <X aria-hidden className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Botón de escritorio (en teléfono y tableta Lumina vive en la barra).
          Se aparta con el pie y cuando el resumen de pago está a la vista. */}
      <div className="fab-slot fab-lumina" data-hidden={hideFab}>
        <button
          ref={fabRef}
          type="button"
          onClick={openChat}
          aria-label={open ? t.lumina.close : t.lumina.open}
          aria-controls="lumina-chat-panel"
          aria-expanded={open}
          className="fab"
        >
          <span className="relative h-full w-[3.25rem] shrink-0 overflow-hidden bg-electric">
            <Image src={MOOD_IMG.Normal} alt="" fill sizes="52px" unoptimized className="object-cover" />
          </span>
          <span className="flex items-center gap-2 pl-3 pr-4 font-semibold">
            {t.lumina.name}
            {open ? <X aria-hidden className="h-4 w-4" /> : <MessageCircle aria-hidden className="h-4 w-4" />}
          </span>
        </button>
      </div>
    </>
  );
}
