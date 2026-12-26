import {
  BARBER_OS_PLAN,
  CONFIGURATOR_MODULES,
  CONFIGURATOR_PLANS,
  ENTRY_SERVICE_PRICES,
  SECTION_PRICE,
  STUDIO_FACTS,
} from "@/lib/catalog";
import { CONTACT_HOURS_ES } from "@/lib/i18n/dictionaries/es";
import { projects } from "@/lib/projects";

/**
 * Acciones de Lumina: además del texto, sus respuestas pueden traer marcas
 * cortas (`[[ver:precios]]`, `[[pagina:conoceme]]`, `[[proyecto:slug]]`,
 * `[[cotizar:full|ecommerce|0|anticipo]]`, `[[whatsapp]]`) que el chat
 * convierte en botones que actúan sobre el sitio: llevar a una sección o a
 * otra página, enseñar proyectos reales, armar el cotizador en vivo o pasarle
 * el resumen a Bryan. Todo se valida contra listas cerradas: una
 * marca desconocida o mal formada simplemente se descarta.
 */

/** Cada respuesta, incluida la guardada en otra página, apunta a la ruta
 * que contiene la información. Los nombres de las marcas siguen siendo válidos. */
export const LUMINA_SECTIONS = {
  proyectos: "/casos#indice",
  casos: "/casos#indice",
  proceso: "/conoceme#proceso",
  stack: "/conoceme#stack",
  servicios: "/crear-web#servicios-entrada",
  precios: "/#precios",
  configurador: "/crear-web#configurador",
  pago: "/crear-web#pago",
  lumina: "/lumina",
  nosotros: "/conoceme#bryan",
  presencia: "/conoceme#presencia",
  faq: "/contacto#faq",
} as const;
export type LuminaSection = keyof typeof LUMINA_SECTIONS;

export const LUMINA_PAGES = {
  conoceme: LUMINA_SECTIONS.nosotros,
  casos: LUMINA_SECTIONS.casos,
  contacto: "/contacto",
  barberias: "/sistema-para-barberias",
  cotizador: LUMINA_SECTIONS.configurador,
} as const;
export type LuminaPage = keyof typeof LUMINA_PAGES;

export type QuoteMode = "anticipo" | "liquidacion";

export interface LuminaQuote {
  plan: string;
  modules: string[];
  sections: number;
  /** Modalidad de pago: 50 % de anticipo o el total de una vez. */
  mode?: QuoteMode;
}

export type LuminaAction =
  | { kind: "go"; section: LuminaSection }
  | { kind: "page"; page: LuminaPage }
  | { kind: "project"; slug: string }
  | { kind: "quote"; quote: LuminaQuote }
  | { kind: "whatsapp" };

/** El historial se comparte entre rutas. Resolvemos al mostrar cada acción
 * para usar el cotizador de la portada solo cuando ya estamos en ella. */
export function luminaActionHref(
  action: Extract<LuminaAction, { kind: "go" | "page" | "project" }>,
  pathname: string,
) {
  if (action.kind === "project") return `/casos#proyecto-${action.slug}`;
  const href = action.kind === "go" ? LUMINA_SECTIONS[action.section] : LUMINA_PAGES[action.page];
  if (pathname === "/") {
    if (href === LUMINA_SECTIONS.configurador) return "/#configurador";
    if (href === LUMINA_SECTIONS.pago) return "/#pago";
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
  | { kind: "go"; section: Exclude<LuminaSection, "pago" | "proyectos" | "casos" | "lumina"> }
  | { kind: "page"; page: "casos" | "contacto" }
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
    .replace(/^(?:(?:oye|hola|lumina|disculpa|por favor|porfa|hey|please) )+/, "")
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
  const request = words.match(/^(?:me puedes mostrar|podrias mostrarme|llevame al?|mandame al?|dirigeme al?|ir al?|quiero ir al?|quiero ver|ensename|muestrame|abre|ver|donde (?:esta|estan|puedo ver)|show me|take me to|open) (.+)$/);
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
  if (/^(?:contacto|contact|datos de contacto|contacto de bryan)$/.test(target)) return { kind: "page", page: "contacto" };
  if (/^(?:casos(?: de estudio)?|portafolio|proyectos(?: de bryan| como el mio)?|trabajos|projects(?: like mine)?|portfolio)$/.test(target)) return { kind: "page", page: "casos" };
  const projectName = target.replace(/^(?:proyecto|caso|sitio|pagina|web|ficha) (?:de )?/, "");
  const project = SHOWCASE.find((p) => normalized(p.name) === projectName);
  return project ? { kind: "project", slug: project.slug } : null;
}

const MARK = /\[\[\s*(ver|pagina|página|proyecto|cotizar|whatsapp)\s*(?::\s*([^\]]*?))?\s*\]\]/gi;

function parseQuote(raw = ""): LuminaQuote | null {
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
export function extractActions(reply: string): { text: string; actions: LuminaAction[] } {
  const actions: LuminaAction[] = [];
  const seen = new Set<string>();
  const add = (key: string, action: LuminaAction) => {
    if (seen.has(key) || actions.length >= 5) return;
    seen.add(key);
    actions.push(action);
  };

  const text = reply.replace(MARK, (_, rawKind: string, rawArg?: string) => {
    const kind = rawKind.toLowerCase();
    const arg = (rawArg ?? "").trim();
    if (kind === "ver" && Object.hasOwn(LUMINA_SECTIONS, arg)) {
      add(`go:${arg}`, { kind: "go", section: arg as LuminaSection });
    } else if ((kind === "pagina" || kind === "página") && Object.hasOwn(LUMINA_PAGES, arg)) {
      add(`page:${arg}`, { kind: "page", page: arg as LuminaPage });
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
export function isLuminaAction(value: unknown): value is LuminaAction {
  if (!value || typeof value !== "object") return false;
  const a = value as Record<string, unknown>;
  if (a.kind === "whatsapp") return true;
  if (a.kind === "go") return typeof a.section === "string" && Object.hasOwn(LUMINA_SECTIONS, a.section);
  if (a.kind === "page") return typeof a.page === "string" && Object.hasOwn(LUMINA_PAGES, a.page);
  if (a.kind === "project") return typeof a.slug === "string" && SHOWCASE_SLUGS.has(a.slug);
  if (a.kind === "quote") {
    const q = a.quote as Record<string, unknown> | undefined;
    return (
      !!q &&
      typeof q.plan === "string" &&
      PLAN_IDS.has(q.plan) &&
      Array.isArray(q.modules) &&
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
export function quoteHref(quote: LuminaQuote, pathname?: string) {
  const params = new URLSearchParams({ plan: quote.plan });
  if (quote.modules.length) params.set("modules", quote.modules.join(","));
  if (quote.sections) params.set("sections", String(quote.sections));
  if (quote.mode) params.set("mode", quote.mode);
  const path = pathname === "/" ? "/" : "/crear-web";
  return `${path}?${params.toString()}#configurador`;
}

/** Evento que escucha el cotizador de la página para armarse en vivo. */
export const LUMINA_QUOTE_EVENT = "lumina:quote";

/**
 * La sección que el visitante tiene en pantalla (la que cruza la mitad del
 * viewport), para que Lumina responda con contexto.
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
const entryPrice = (id: string) => ENTRY_SERVICE_PRICES.find((e) => e.id === id);

/**
 * Lo que Lumina puede vender, con los precios leídos del catálogo (la fuente
 * única): si un precio cambia en lib/catalog.ts, el prompt cambia con él y
 * Lumina nunca repite un número viejo ni inventa uno.
 */
export function catalogPrompt() {
  const landing = entryPrice("landingEsencial");
  const site = planPrice("full");
  return `PRECIOS REALES (los únicos que existen; nunca inventes otros, ni descuentos, ni promociones, ni meses sin intereses):
Servicios de entrada (sección "servicios" de Arma tu web):
- Tarjeta de presentación digital: ${mxn(entryPrice("tarjetaDigital")?.price ?? 0)}
- Tarjeta de presentación imprimible: ${mxn(entryPrice("tarjetaImprimible")?.price ?? 0)}
- Firma de correo profesional: ${mxn(entryPrice("firmaCorreo")?.price ?? 0)}
- Kit de presencia digital: ${mxn(entryPrice("kitPresencia")?.price ?? 0)}
- Landing page esencial: ${landing?.from ? "desde " : ""}${mxn(landing?.price ?? 0)}
Cotizador (sección "configurador", se arma con [[cotizar:...]]):
- Landing, una página que vende (plan landing): ${mxn(planPrice("landing"))}, lista desde ${STUDIO_FACTS.deliveryDays} días hábiles. Incluye diseño a medida, textos, botón de WhatsApp, SEO básico, dominio y hosting el primer año.
- Sitio web a medida (plan full): ${mxn(site)}
- Actualización de un sitio que ya tienes (plan update): ${mxn(planPrice("update"))}
- Mantenimiento mensual (plan maintenance): ${mxn(planPrice("maintenance"))} al mes
- Módulos extra: tienda en línea (ecommerce) ${mxn(modulePrice("ecommerce"))}, pagos en línea (payments) ${mxn(modulePrice("payments"))}, mantenimiento (maintenance) ${mxn(modulePrice("maintenance"))}; sección adicional ${mxn(SECTION_PRICE)} cada una.
Sistema para barberías (Barber OS, página "barberias"): ${mxn(BARBER_OS_PLAN.monthly)} al mes con el setup incluido y ${BARBER_OS_PLAN.trialDays} días de prueba gratis. Caso real: Barbería CortMart.
Garantía: ${STUDIO_FACTS.guaranteeDays} días contra defectos + ${STUDIO_FACTS.adjustmentDays} días de ajustes menores después de la entrega. Dominio, hosting y archivos quedan a nombre del cliente.
Horario y modalidad de atención de Bryan en sus propias palabras — «${CONTACT_HOURS_ES}» Si piden una visita, ofrece el botón [[whatsapp]] para coordinarla con Bryan. No confirmes citas ni zonas de cobertura.
Trayectoria: Bryan diseña y programa desde ${STUDIO_FACTS.since}; estudio BryanF Design desde ${STUDIO_FACTS.studioSince}; ${STUDIO_FACTS.projects} proyectos.
Formas de pago: el total de una vez, o 50 % de anticipo para arrancar y 50 % contra entrega, cuando el proyecto está listo y aprobado (en el cotizador: modo "anticipo"). Ejemplo real: el sitio de ${mxn(site)} arranca con ${mxn(Math.ceil(site * 0.5))} hoy. Se paga con tarjeta (Stripe), Mercado Pago o transferencia SPEI.

PRESUPUESTO Y NEGOCIACIÓN (eres vendedora: ayudas a cerrar, pero con honestidad):
- Si te dan un presupuesto (por ejemplo ${mxn(1000)} o ${mxn(1500)}), dile con claridad qué SÍ cabe usando solo la lista de arriba, recomienda la mejor opción para su caso y llévalo a verla: [[ver:servicios]] para los servicios de entrada o [[cotizar:...]] para el cotizador.
- Si dice que está caro, que se le hace justo o que no le alcanza, primero pregúntale con calma cuánto tiene pensado invertir y para qué quiere la web. Con su número, arma el alcance que cabe: menos secciones, empezar con el kit o la landing y crecer después, o usar el 50 % de anticipo para arrancar hoy y pagar el resto a la entrega.
- Negociar es ajustar el ALCANCE a su presupuesto, nunca bajar el precio. Si nada cabe, dilo con cariño y ofrece la opción más cercana o hablar con Bryan.
- Para cerrar, ofrece el siguiente paso concreto: dejarle el paquete armado en el cotizador para pagar ahí el anticipo o el total (al pagar llena un brief corto y Bryan arranca), o pasarle su resumen a Bryan por WhatsApp con [[whatsapp]].`;
}

/** Bloque del prompt con las acciones y el portafolio disponible. */
export function actionsPrompt(section: string) {
  const list = SHOWCASE.map((p) => `${p.slug} — ${p.name} — ${p.desc || "sitio web"}`).join("\n");
  return `ACCIONES EN EL SITIO: al final de tu respuesta puedes añadir marcas; el sitio las convierte en botones (no las expliques ni las pongas a mitad del texto):
- [[ver:SECCION]] lleva al usuario a una sección. SECCION: proyectos, casos, proceso, servicios (servicios de entrada con sus precios), precios (Landing, Sitio completo y Software con lo que incluyen), configurador (arma su web), pago (el paso de pago del configurador: tarjeta, Mercado Pago o SPEI), nosotros (la historia de Bryan en Conóceme), presencia (mapa de países con clientes), stack (herramientas) o faq (preguntas de Contacto).
- [[pagina:PAGINA]] lleva a otra página del sitio. PAGINA: conoceme (quién es Bryan, el fundador y dueño), casos (casos de estudio completos), contacto (canales y todas las preguntas frecuentes), barberias (sistema para barberías) o cotizador (usa el configurador de la página si está disponible).
- [[proyecto:SLUG]] muestra la ficha de un proyecto real con su portada (máx. 3, solo slugs de la lista).
- [[cotizar:PLAN|MODULOS|SECCIONES|MODO]] arma el cotizador en vivo frente al usuario. PLAN: landing (landing de una página), full (sitio a medida), update (actualización) o maintenance (mantenimiento). MODULOS: ecommerce, payments, maintenance separados por coma, o vacío. SECCIONES extra: 0 a 10. MODO (opcional): anticipo (paga 50 % hoy) o liquidacion (paga todo). Ej.: [[cotizar:full|ecommerce,payments|0]] o [[cotizar:full||0|anticipo]].
- [[whatsapp]] botón para mandarle a Bryan por WhatsApp el resumen de esta conversación.
Cuándo usarlas: si pregunta quién es Bryan, quién es el dueño o quién está detrás, contesta en una línea y usa solo [[ver:nosotros]]; si pregunta cómo trabaja, [[ver:proceso]]; si pregunta con qué herramientas, [[ver:stack]]; si pregunta cuánto cuesta una landing, [[ver:precios]]; si pregunta cómo pagar o por Mercado Pago, [[ver:pago]]; si pide ejemplos de barberías, [[pagina:barberias]]; si dice "quiero mi página", [[cotizar:landing||0]] y [[whatsapp]]; si dice su giro o pide ejemplos, 1 a 3 [[proyecto:...]] parecidos (si no sabes su giro, pregúntalo); si da un presupuesto, quiere precio o armar su web, [[cotizar:...]] o [[ver:servicios]] con lo que cabe; si quiere hablar con alguien o ya está decidido, [[whatsapp]]; si busca algo del sitio, [[ver:...]] o [[pagina:...]].
Portafolio (slug — nombre — giro):
${list}
El usuario está viendo ahora la sección: ${section}.`;
}
