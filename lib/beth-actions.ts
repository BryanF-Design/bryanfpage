import {
  CONFIGURATOR_MODULES,
  CONFIGURATOR_PLANS,
} from "@/lib/catalog";
import { projects } from "@/lib/projects";

/**
 * Acciones de Beth: además del texto, sus respuestas pueden traer marcas
 * cortas (`[[ver:precios]]`, `[[pagina:conoceme]]`, `[[proyecto:slug]]`,
 * `[[cotizar:full|ecommerce|0|anticipo]]`, `[[whatsapp]]`) que el chat
 * convierte en botones que actúan sobre el sitio: llevar a una sección o a
 * otra página, enseñar proyectos reales, armar el cotizador en vivo o pasarle
 * el resumen a Bryan. Todo se valida contra listas cerradas: una
 * marca desconocida o mal formada simplemente se descarta.
 */

/** Cada respuesta, incluida la guardada en otra página, apunta a la ruta
 * que contiene la información. Los nombres de las marcas siguen siendo válidos. */
export const BETH_SECTIONS = {
  proyectos: "/casos#indice",
  casos: "/casos#indice",
  proceso: "/conoceme#proceso",
  stack: "/conoceme#stack",
  servicios: "/crear-web#servicios-entrada",
  precios: "/#precios",
  configurador: "/crear-web#configurador",
  pago: "/crear-web#pago",
  beth: "/beth",
  nosotros: "/conoceme#bryan",
  presencia: "/conoceme#presencia",
  faq: "/contacto#faq",
} as const;
export type BethSection = keyof typeof BETH_SECTIONS;

export const BETH_PAGES = {
  conoceme: BETH_SECTIONS.nosotros,
  casos: BETH_SECTIONS.casos,
  contacto: "/contacto",
  tarjeta: "/tarjeta",
  software: "/software-a-medida-mexico",
  barberias: "/sistema-para-barberias",
  cotizador: BETH_SECTIONS.configurador,
} as const;
export type BethPage = keyof typeof BETH_PAGES;

export type QuoteMode = "anticipo" | "liquidacion";

export interface BethQuote {
  plan: string;
  modules: string[];
  sections: number;
  /** Modalidad de pago: 50 % de anticipo o el total de una vez. */
  mode?: QuoteMode;
}

export type BethAction =
  | { kind: "go"; section: BethSection }
  | { kind: "page"; page: BethPage }
  | { kind: "project"; slug: string }
  | { kind: "quote"; quote: BethQuote }
  | { kind: "whatsapp" };

/** El historial se comparte entre rutas. Resolvemos al mostrar cada acción
 * para usar el cotizador de la portada solo cuando ya estamos en ella. */
export function bethActionHref(
  action: Extract<BethAction, { kind: "go" | "page" | "project" }>,
  pathname: string,
) {
  if (action.kind === "project") return `/casos#proyecto-${action.slug}`;
  const href = action.kind === "go" ? BETH_SECTIONS[action.section] : BETH_PAGES[action.page];
  if (pathname === "/") {
    if (href === BETH_SECTIONS.configurador) return "/#configurador";
    if (href === BETH_SECTIONS.pago) return "/#pago";
  }
  return href;
}

const PLAN_IDS = new Set(CONFIGURATOR_PLANS.map((p) => p.id));
const MODULE_IDS = new Set(CONFIGURATOR_MODULES.map((m) => m.id));
/** Fichas con captura o portada propia. */
const SHOWCASE = projects.filter((p) => p.shots !== false || p.cover);
const SHOWCASE_SLUGS = new Set(SHOWCASE.map((p) => p.slug));

/**
 * Solo el texto escrito por el visitante puede iniciar un recorrido. La
 * respuesta del modelo nunca se interpreta como una orden de navegación.
 * Pagos, presupuestos y URLs externas no son destinos válidos aquí.
 */
export type RequestedDestination =
  | { kind: "go"; section: Exclude<BethSection, "pago" | "proyectos" | "casos" | "beth"> }
  | { kind: "page"; page: "casos" | "contacto" | "tarjeta" }
  | { kind: "project"; slug: string };

function normalized(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?¡!.,:;。？、]/g, " ").replace(/\s+/g, " ").trim();
}

export function mentionedProjects(question: string) {
  const words = ` ${normalized(question)} `;
  return SHOWCASE.filter((project) => words.includes(` ${normalized(project.name)} `));
}

export function requestedDestination(question: string): RequestedDestination | null {
  // Frases completas, no palabras sueltas. Una duda de precio, una negación
  // o dos destinos en una misma frase deben dejar al visitante en el chat.
  const words = normalized(question)
    .replace(/^(?:(?:oye|hola|beth|disculpa|por favor|porfa|hey|please) )+/, "")
    .replace(/ (?:por favor|porfa|gracias|please)$/, "");
  const subject = words.replace(/^(?:quisiera saber|quiero saber|me puedes decir|podrias decirme|dime|sabes) /, "");
  if (/^(?:quien es (?:bryan(?: f(?: design)?| fernando(?: lopez)?)?|bryanf(?: design)?|el (?:dueno|fundador|disenador)(?: de bryanf(?: design)?)?)|quien esta detras de (?:bryanf(?: design)?|este sitio)|(?:cuentame |cual es )?(?:la )?(?:historia|trayectoria) de bryan|como empezo bryan|(?:cuentame|hablame) (?:mas )?(?:de|sobre) bryan|mas (?:de|sobre) bryan|who is bryan|qui est bryan|wer ist bryan|quem e (?:o )?bryan|bryanとは|bryan 是谁)$/.test(subject)) {
    return { kind: "go", section: "nosotros" };
  }
  if (/^(?:como (?:trabaja bryan|trabajan|trabajas|es (?:el|tu|su) proceso(?: de trabajo| de bryan)?)|how does bryan work)$/.test(subject)) {
    return { kind: "go", section: "proceso" };
  }
  if (/^(?:que (?:tecnologias|herramientas|lenguajes|stack) (?:usan?|usas|utiliza|utilizas|maneja)(?: bryan)?|con que programa bryan|what tools does bryan use)$/.test(subject)) {
    return { kind: "go", section: "stack" };
  }
  if (/^(?:donde|en que (?:paises|lugares|ciudades|empresas)) (?:ha|has|han|he) trabajado(?: bryan)?$|^where (?:has bryan|have you) worked$/.test(subject)) {
    return { kind: "go", section: "presencia" };
  }
  if (/^(?:como (?:puedo )?(?:contactar|localizar|hablar con|comunicarme con)(?: a)? bryan|como (?:te |los )?contacto|quiero (?:hablar con|contactar a) bryan|how (?:can|do) i contact bryan)$/.test(subject)) {
    return { kind: "page", page: "contacto" };
  }
  if (/^(?:que servicios (?:ofrecen?|ofreces|tienen?|tienes|dan|das)|cuales son (?:sus|tus|los) servicios|what services do you offer)$/.test(subject)) {
    return { kind: "go", section: "precios" };
  }
  const projectQuestion = subject.match(/^que (?:es|(?:hiciste|hicieron) para) (.+)$/);
  if (projectQuestion) {
    const project = SHOWCASE.find((p) => normalized(p.name) === projectQuestion[1]);
    if (project) return { kind: "project", slug: project.slug };
  }
  const request = words.match(/^(?:me puedes mostrar|podrias mostrarme|puedes mostrarme|puedes llevarme al?|llevame al?|mandame al?|dirigeme al?|ir al?|quiero ir al?|quiero ver|ensename|muestrame|abre|ver|donde (?:esta|estan|puedo ver)|show me|take me to|open) (.+)$/);
  if (!request) return null;
  const target = request[1]
    .replace(/^(?:la seccion de |el apartado de |apartado de )/, "")
    .replace(/^(?:el|la|los|las|sus|tus|tu|su|the|your) /, "");
  if (/^(?:bryan|sobre bryan|nosotros|quien es bryan|historia de bryan|biografia de bryan|perfil de bryan)$/.test(target)) return { kind: "go", section: "nosotros" };
  if (/^(?:proceso(?: de trabajo| de bryan)?|workflow|process)$/.test(target)) return { kind: "go", section: "proceso" };
  if (/^(?:herramientas|stack|tecnologias|lenguajes|tools)(?: de bryan)?$/.test(target)) return { kind: "go", section: "stack" };
  if (/^(?:presencia|mapa|mapa de clientes|donde (?:ha|has|han|he) trabajado(?: bryan)?|map)$/.test(target)) return { kind: "go", section: "presencia" };
  if (/^(?:precios|planes|paquetes|servicios|pricing|prices|services)$/.test(target)) return { kind: "go", section: "precios" };
  if (/^(?:servicios de entrada|tarjetas y firmas)$/.test(target)) return { kind: "go", section: "servicios" };
  if (/^(?:cotizador|configurador|arma tu web|configurator)$/.test(target)) return { kind: "go", section: "configurador" };
  if (/^(?:faq|preguntas frecuentes|ayuda|help)$/.test(target)) return { kind: "go", section: "faq" };
  if (/^(?:tarjeta(?: digital| de presentacion)?(?: de bryan(?: f)?)?|business card|bryan['’]s (?:digital |business )?card)$/.test(target)) {
    return { kind: "page", page: "tarjeta" };
  }
  if (/^(?:contacto|contact|datos de contacto|contacto de bryan)$/.test(target)) return { kind: "page", page: "contacto" };
  if (/^(?:casos(?: de estudio)?|portafolio|proyectos(?: de bryan| como el mio)?|trabajos|projects(?: like mine)?|portfolio)$/.test(target)) return { kind: "page", page: "casos" };
  const projectName = target.replace(/^(?:proyecto|caso|sitio|pagina|web|ficha) (?:de )?/, "");
  const project = SHOWCASE.find((p) => normalized(p.name) === projectName);
  return project ? { kind: "project", slug: project.slug } : null;
}

const MARK = /\[\[\s*(ver|pagina|página|proyecto|cotizar|whatsapp)\s*(?::\s*([^\]]*?))?\s*\]\]/gi;

function parseQuote(raw = ""): BethQuote | null {
  const [plan = "", modules = "", sections = "0", mode = ""] = raw.split("|").map((s) => s.trim());
  if (!PLAN_IDS.has(plan)) return null;
  const n = Number(sections);
  const m = mode.toLowerCase();
  return {
    ...(m === "anticipo" || m === "liquidacion" ? { mode: m as QuoteMode } : {}),
    plan,
    modules: modules
      .split(",")
      .map((m) => m.trim())
      .filter((m, i, all) => MODULE_IDS.has(m) && all.indexOf(m) === i),
    sections: Number.isFinite(n) ? Math.max(0, Math.min(10, Math.floor(n))) : 0,
  };
}

/** Separa el texto de las marcas. Máximo 3 proyectos y 5 acciones. */
export function extractActions(reply: string): { text: string; actions: BethAction[] } {
  const actions: BethAction[] = [];
  const seen = new Set<string>();
  const add = (key: string, action: BethAction) => {
    if (seen.has(key) || actions.length >= 5) return;
    seen.add(key);
    actions.push(action);
  };

  const text = reply.replace(MARK, (_, rawKind: string, rawArg?: string) => {
    const kind = rawKind.toLowerCase();
    const arg = (rawArg ?? "").trim();
    if (kind === "ver" && Object.hasOwn(BETH_SECTIONS, arg)) {
      add(`go:${arg}`, { kind: "go", section: arg as BethSection });
    } else if ((kind === "pagina" || kind === "página") && Object.hasOwn(BETH_PAGES, arg)) {
      add(`page:${arg}`, { kind: "page", page: arg as BethPage });
    } else if (kind === "proyecto" && SHOWCASE_SLUGS.has(arg)) {
      if (actions.filter((a) => a.kind === "project").length < 3) {
        add(`project:${arg}`, { kind: "project", slug: arg });
      }
    } else if (kind === "cotizar") {
      const quote = parseQuote(arg);
      if (quote) add("quote", { kind: "quote", quote });
    } else if (kind === "whatsapp") {
      add("whatsapp", { kind: "whatsapp" });
    }
    return "";
  });

  // Quita lo que quedó colgando donde estaban las marcas: <br> sueltos,
  // enlaces vacíos y frases como "puedes verlo aquí: ." (nunca un enlace roto).
  const clean = text
    .replace(/<a\b[^>]*>\s*<\/a>/gi, "")
    .replace(/\s*(?:aqu[ií]|ac[aá]|here|ici|hier|aqui)\s*:?\s*(?=[.!?…]|<br|$)/gi, "")
    .replace(/:\s*(?=[.!?…])/g, "")
    // "puedes ver más en." / "see more at." cuando la marca quedó a media frase
    .replace(/\s+(?:en|in|at|dans|auf|em|sur)\s*(?=[.!?…](?:\s|<|$))/gi, "")
    .replace(/\s+([.!?,])/g, "$1")
    .replace(/(\s*<br\s*\/?>\s*)+$/i, "")
    .trim();
  return { text: clean, actions };
}

/** Valida acciones guardadas en sessionStorage (pueden venir alteradas). */
export function isBethAction(value: unknown): value is BethAction {
  if (!value || typeof value !== "object") return false;
  const a = value as Record<string, unknown>;
  if (a.kind === "whatsapp") return true;
  if (a.kind === "go") return typeof a.section === "string" && Object.hasOwn(BETH_SECTIONS, a.section);
  if (a.kind === "page") return typeof a.page === "string" && Object.hasOwn(BETH_PAGES, a.page);
  if (a.kind === "project") return typeof a.slug === "string" && SHOWCASE_SLUGS.has(a.slug);
  if (a.kind === "quote") {
    const q = a.quote as Record<string, unknown> | undefined;
    return (
      !!q &&
      typeof q.plan === "string" &&
      PLAN_IDS.has(q.plan) &&
      Array.isArray(q.modules) &&
      q.modules.length === new Set(q.modules).size &&
      q.modules.every((m) => typeof m === "string" && MODULE_IDS.has(m)) &&
      typeof q.sections === "number" &&
      Number.isInteger(q.sections) && q.sections >= 0 && q.sections <= 10 &&
      (q.mode === undefined || q.mode === "anticipo" || q.mode === "liquidacion")
    );
  }
  return false;
}

/** Las propuestas compartidas conservan su URL independiente en /crear-web.
 * Solo una aplicación directa desde el chat de inicio usa la propia portada. */
export function quoteHref(quote: BethQuote, pathname?: string) {
  const params = new URLSearchParams({ plan: quote.plan });
  if (quote.modules.length) params.set("modules", quote.modules.join(","));
  if (quote.sections) params.set("sections", String(quote.sections));
  if (quote.mode) params.set("mode", quote.mode);
  const path = pathname === "/" ? "/" : "/crear-web";
  return `${path}?${params.toString()}#configurador`;
}

/** Evento que escucha el cotizador de la página para armarse en vivo. */
export const BETH_QUOTE_EVENT = "beth:quote";

/**
 * La sección que el visitante tiene en pantalla (la que cruza la mitad del
 * viewport), para que Beth responda con contexto.
 */
export function currentSectionLabel(): string {
  if (typeof document === "undefined") return "inicio";
  const y = window.innerHeight / 2;
  const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[id], footer#site-footer"));
  const hit = sections.find((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= y && r.bottom >= y;
  });
  return hit?.id || "inicio";
}

export const mxn = (n: number) => `$${n.toLocaleString("en-US")} MXN`;
export const planPrice = (id: string) => CONFIGURATOR_PLANS.find((p) => p.id === id)?.price ?? 0;
export const modulePrice = (id: string) => CONFIGURATOR_MODULES.find((m) => m.id === id)?.price ?? 0;
