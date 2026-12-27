import { ENTRY_SERVICE_PRICES, SECTION_PRICE, SOFTWARE_FROM_MXN, STUDIO_FACTS } from "./catalog";
import { quotePayableNow, quoteProjectTotal } from "./quote";
import { mxn, planPrice, type BethAction, type BethQuote } from "./beth-actions";
import { DEFAULT_USD_MXN_RATE } from "./currency";

type Advice = { content: string; actions: BethAction[] };
type History = { role: "user" | "assistant"; actions?: BethAction[] }[];
const entry = (id: string) => ENTRY_SERVICE_PRICES.find(p => p.id === id)!.price;
const base = (plan: string, modules: string[] = []): BethQuote => ({ plan, modules, sections: 0, mode: "anticipo" });
const planNames: Record<string, string> = {
  full: "Sitio de hasta 5 secciones", landing: "Landing de una página", update: "Actualización web", maintenance: "Mantenimiento mensual",
};
const moduleNames: Record<string, string> = {
  ecommerce: "tienda", payments: "pasarela de pagos", maintenance: "mantenimiento",
};
const benefits: Record<string, string> = {
  landing: "Incluye diseño, textos, WhatsApp, SEO básico y un año de dominio y alojamiento.",
  full: "Incluye dominio y alojamiento el primer año, correos y capacitación.",
  update: "Renovamos diseño y velocidad en móvil y revisamos WhatsApp y SEO técnico.",
  maintenance: "Incluye respaldos, revisión de seguridad y soporte cada mes.",
};
export function previousQuote(history: History) {
  for (const turn of history.slice(-8).reverse()) {
    if (turn.role !== "assistant") continue;
    const action = turn.actions?.find(a => a.kind === "quote");
    if (action?.kind === "quote") return action.quote;
    // Una recomendación de tarjeta o firma cierra la negociación de la web.
    if (turn.actions?.some(a => (a.kind === "go" && a.section === "servicios") ||
        (a.kind === "page" && ["software", "tarjeta", "barberias"].includes(a.page)))) return;
  }
}
export function proposalTotal(q: BethQuote) {
  return quoteProjectTotal({ planId: q.plan, moduleIds: q.modules, sections: q.sections }, "MXN", DEFAULT_USD_MXN_RATE);
}
export function proposalName(q: BethQuote) {
  const parts = [planNames[q.plan], ...q.modules.map(id => moduleNames[id])];
  if (q.sections) parts.push(q.sections === 1 ? "1 sección extra" : q.sections + " secciones extra");
  return parts.join(" + ");
}
function offer(q: BethQuote, intro?: string, detail?: string): Advice {
  const total = proposalTotal(q);
  const now = quotePayableNow(total, q.mode ?? "anticipo");
  const pay = q.plan === "maintenance" ? "Precio por mes." : q.mode === "liquidacion"
    ? "Un solo pago por el total."
    : "Empiezas con " + mxn(now) + " y pagas " + mxn(total - now) + " al aprobar la entrega.";
  return {
    content: [intro, `<strong>${proposalName(q)} · ${mxn(total)}</strong>`, detail ?? benefits[q.plan], pay].filter(Boolean).join("<br>"),
    actions: [{ kind: "quote", quote: q }],
  };
}

type Budget = { amount: number; deposit: boolean };
/** Pesos mexicanos. Un número de secciones, de teléfono o de días no es un presupuesto. */
export function readBudget(text: string): Budget | null {
  if (/\busd\b|dolar|euro|€|us\$/.test(text)) return null;
  const amount = /(?:^|[^\d])(?:\$\s*)?(\d{1,3}(?:[, .]\d{3})+|\d{1,6})(?:[.,](\d{1,2}))?\s*(mil|k)?\b(?!\s*(?:%|seccion|dia|producto|mes|usuario|articulo|pagina|unidades|visita|cliente|ano))/g;
  const amounts = [...text.matchAll(amount)].filter(m => {
    const before = text.slice(0, m.index);
    const value = Number(m[1].replace(/[,. ]/g, ""));
    return (m[3] || value >= 100 || m[0].includes("$") || /pesos|mxn/.test(text)) &&
      !/(?:telefono|celular|whatsapp|codigo|folio|desde el|en el)\s*$/.test(before);
  });
  if (amounts.length !== 1) return null;
  const m = amounts[0];
  if (!m[3] && !/\$|pesos|mxn|tengo|cuento con|presupuesto|me alcanza|puedo|dispongo|tope|invertir|hasta|alcanza con|solo|cuesta|ofrezco|dejar|gast|anticipo|hoy|arrancar|empezar|pagar|baj[ae]|^\s*\d+[.,]?\d*\s*$/.test(text)) return null;
  const value = Number(m[1].replace(/[,. ]/g, "")) + Number("0." + (m[2] || "0"));
  const deposit = !/total|en todo|presupuesto completo/.test(text) && /anticipo|adelanto|de entrada|pago inicial|hoy|para (?:arrancar|empezar|iniciar)/.test(text);
  return { amount: Math.floor(value * (m[3] ? 1000 : 1)), deposit };
}

function smallerStart(max: number): Advice {
  const kit = entry("kitPresencia"), card = entry("tarjetaDigital");
  const print = entry("tarjetaImprimible"), signature = entry("firmaCorreo");
  const picked = max >= kit ? "El kit de presencia de " + mxn(kit) + " combina tarjeta digital, firma de correo, QR, portada para redes y tratamiento de foto."
    : max >= card ? "Con la tarjeta digital de " + mxn(card) + " puedes compartir tu contacto y llevar clientes a WhatsApp."
    : max >= print ? "Puedes empezar por la tarjeta imprimible de " + mxn(print) + "."
    : max >= signature ? "Puedes empezar por una firma de correo profesional de " + mxn(signature) + "."
    : "La opción de entrada más económica es la firma de correo de " + mxn(signature) + ".";
  return {
    content: `Una landing cuesta <strong>${mxn(planPrice("landing"))}</strong>. El anticipo cubre la mitad y queda otra mitad al entregar.<br>${picked}`,
    actions: [{ kind: "go", section: "servicios" }],
  };
}

// Respetar el objetivo antes de quitar funciones. Al reducir el alcance,
// explicitar qué queda para una segunda etapa, sin descuentos ficticios.
function fit(request: BethQuote, budget: Budget | null): Advice {
  const original = proposalTotal(request);
  const ceiling = budget ? budget.amount * (budget.deposit && request.plan !== "maintenance" ? 2 : 1) : original - 1;
  const proposal = { ...request, modules: [...request.modules] };
  if (ceiling >= original) return offer(proposal, budget?.deposit
    ? "Tu anticipo cubre el primer pago. Esta es la inversión completa."
    : "Cabe en tu presupuesto. Te propongo esta opción.");
  let cost = original;
  const postponed: string[] = [];
  if (proposal.sections) {
    const cut = Math.min(proposal.sections, Math.ceil((cost - ceiling) / SECTION_PRICE));
    proposal.sections -= cut;
    postponed.push(cut === 1 ? "una sección extra" : cut + " secciones extra");
    cost = proposalTotal(proposal);
  }
  for (const id of ["maintenance", "payments", "ecommerce"]) {
    if (cost <= ceiling || !proposal.modules.includes(id)) continue;
    proposal.modules = proposal.modules.filter(m => m !== id);
    postponed.push((id === "maintenance" ? "el " : "la ") + moduleNames[id]);
    cost = proposalTotal(proposal);
  }
  if (cost > ceiling && proposal.plan === "full" && ceiling >= planPrice("landing")) {
    proposal.plan = "landing";
    postponed.push("el sitio de varias secciones");
    cost = proposalTotal(proposal);
  }
  if (cost > ceiling) {
    if (!budget) return offer(request, "Esta es la tarifa base publicada.", benefits[request.plan]);
    const cap = budget.amount;
    if (request.plan === "update" || request.plan === "maintenance") {
      return { content: `${planNames[request.plan]} cuesta ${mxn(planPrice(request.plan))}. Tu presupuesto no cubre este servicio. No puedo reducir su tarifa.`, actions: [{ kind: "go", section: "precios" }] };
    }
    const smaller = smallerStart(cap);
    if (request.modules.includes("ecommerce")) smaller.content = "La tienda solicitada cuesta " + mxn(original) + ". " + smaller.content;
    return smaller;
  }
  const why = proposal.modules.includes("payments") ? "Conservas el cobro en línea."
    : proposal.modules.includes("ecommerce") ? "Conservas el carrito y puedes acordar el pago por WhatsApp."
    : request.modules.includes("ecommerce") ? "Puedes captar pedidos por WhatsApp, sin carrito ni cobro automático." : "";
  return offer(proposal,
    `La propuesta inicial suma ${mxn(original)}. Si aplazamos ${new Intl.ListFormat("es-MX").format(postponed)}, ahorras <strong>${mxn(original - cost)}</strong>.`,
    why || benefits[proposal.plan],
  );
}

/** Resuelve preguntas comerciales sin consumir la API. Los enlaces de pago
 * siguen siendo una elección explícita en el configurador. */
export function advise(question: string, previous?: BethQuote): Advice | null {
  const text = question.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const info = (content: string, section: "faq" | "pago" | "servicios" | "proceso" | "precios" = "faq"): Advice =>
    ({ content, actions: [{ kind: "go", section }] });
  if (/\busd\b|dolar|euro|€|us\$|barber|ejemplos?|portafolio|hablar con|contacta[rn]? a|cita con|agendar con|proyectos anteriores/.test(text)) return null;
  const pricing = /cuanto (?:me |me saldria |sale|es|cuesta|vale|cobran)|cost[ao]|precio|cotiz|que incluye|que trae/.test(text);
  const budget = readBudget(text);
  if (/sistema a medida|software|sistema (?:de|para) (?:factur|reserv|inventario|pedidos)/.test(text)) {
    if (!pricing && !budget && !/que (?:pued|hacen)|inversi[oó]n|desde cuanto/.test(text)) return null;
    const intro = budget && (budget.amount * (budget.deposit ? 2 : 1) < SOFTWARE_FROM_MXN)
      ? "Ese presupuesto queda por debajo del precio de partida. Si lo que necesitas es captar pedidos, podemos empezar con una web y WhatsApp."
      : "Para empezar, elegiría el proceso que más tiempo te quita. Después podemos añadir reportes e integraciones.";
    return {
      content: `<strong>Software a medida desde ${mxn(SOFTWARE_FROM_MXN)}</strong><br>${intro} El total depende de los usuarios, permisos y funciones.`,
      actions: [{ kind: "page", page: "software" }, { kind: "go", section: "precios" }],
    };
  }
  const objection = /car[ao]s?\b|carisim|ajustar (?:el )?precio|barat|economi|descuento|negoci(?:ar|able|amos|acion)|rebaja|mejor precio|no me alcanza|no puedo pagar|baja(?:r|le)|menos dinero|muy justo|mas accesible/.test(text);
  const complete = /liquida|pago (?:completo|total|unico)|(?:pagar|pago) (?:de contado|todo|el total)|sin anticipo|una sola exhibicion/.test(text);
  const advance = /anticipo|50\s*%|mitad|dos pagos|adelanto/.test(text);
  const shop = /\btienda\b|e-?commerce|carrito|vender productos|venta de productos/.test(text);
  const payment = /(?:con |aceptar |y |agrega[r]? |anade |sin |quita[r]? |inclu\w+ )pagos?\b|pasarela|cobr(?:ar|o) (?:en linea|con tarjeta|online)|pagos? (?:en linea|online|con tarjeta)/.test(text);
  const noPayment = /(?:sin |quita(?:le|r)? |retira |elimina |no (?:quiero|necesito) )(?:los |la |el )?(?:pagos?|pasarela|cobro)/.test(text);
  const maintenance = /mantenimiento|soporte mensual/.test(text);
  const landing = /landing|una sola pagina|una pagina sencilla|web sencilla/.test(text);
  const fullSize = !/(?:agrega|suma|anade|resta|quita|retira)/.test(text) &&
    /\b(?:[2-5]|dos|tres|cuatro|cinco) secciones(?! (?:extra|adicional|mas))/.test(text);
  const full = fullSize || /sitio (?:web )?(?:completo|a medida)|web (?:completa|a medida)|varias (?:paginas|secciones)|hasta (?:5|cinco) secciones/.test(text);
  const update = /actualiza(?:r|cion)|renovar|rediseno de (?:mi|una) web/.test(text);
  const project = /(?:quiero|necesito|busco|cotiza) (?:armar |crear |hacer |contratar )?(?:mi|una?|la) (?:pagina|web|sitio)|recibir pedidos por whatsapp/.test(text);
  const extra = text.match(/\b(\d+)\s+seccion(?:es)?\s*(?:adicional|extra|mas)/) ??
    (previous ? text.match(/(?:agrega|suma|anade|quita|resta)(?:le|r)?\s+(\d+)\s+seccion/) : null);
  const removeAll = /(?:quita|retira|sin|elimina)(?:le|r)? (?:las )?(?:secciones|extras)|sin (?:ningun )?extra/.test(text);
  const amendment = extra || removeAll || noPayment || payment || maintenance;
  const changing = !!previous && /(?:agrega|quita|incluye|anade|suma|sin|retira|ponle|elimina|con |y si)/.test(text);
  const newRequest = shop || landing || full || update || project || maintenance;
  const order = !!previous && /me interesa|adelante|acepto|me sirve|me quedo con|lo quiero|vamos|contratar|me convence|empecemos|cerramos|como empiezo|quiero pagar|siguiente paso/.test(text);

  if (/tarjeta (?:de presentacion|digital|imprimible)|firma (?:de )?(?:correo|email)|kit de presencia/.test(text)) {
    const [name, id] = /imprimible/.test(text) ? ["Tarjeta imprimible", "tarjetaImprimible"] :
      /kit de presencia/.test(text) ? ["Kit de presencia digital", "kitPresencia"] :
      /firma/.test(text) ? ["Firma de correo profesional", "firmaCorreo"] : ["Tarjeta digital", "tarjetaDigital"];
    if (id === "tarjetaDigital") return {
      content: `<strong>${name} · ${mxn(entry(id))}</strong><br>Comparte tus datos por enlace o QR para que tus clientes guarden tu contacto y te escriban por WhatsApp. Puedes probar la de Bryan.`,
      actions: [{ kind: "page", page: "tarjeta" }, { kind: "go", section: "servicios" }],
    };
    return info(`<strong>${name} · ${mxn(entry(id))}</strong><br>Puedes consultar lo que incluye en los servicios de entrada.`, "servicios");
  }
  if (!budget && !objection && !amendment && !order) {
    if (/garantia|ajustes menores|defectos|que pasa despues/.test(text)) {
      return info(`Tienes <strong>${STUDIO_FACTS.guaranteeDays} días de garantía</strong> contra defectos y ${STUDIO_FACTS.adjustmentDays} días de ajustes menores tras la entrega. Las funciones nuevas se cotizan aparte.`);
    }
    if (/cuanto (?:se )?(?:tarda|demora|tiempo)|plazo|cuando (?:podria|queda|entregan)|para manana/.test(text)) {
      return info(`Una landing puede estar lista desde <strong>${STUDIO_FACTS.deliveryDays} días hábiles</strong> con el contenido completo. La fecha de una tienda o un sitio con más secciones depende del alcance.`, "proceso");
    }
    if (/dominio|hosting|alojamiento|mis accesos|de quien (?:es|sera)/.test(text) && !/renov|segundo ano/.test(text)) {
      return info("La landing y el sitio completo incluyen <strong>dominio y alojamiento el primer año</strong>. El dominio, el hosting y los archivos quedan a tu nombre.");
    }
    if (/como (?:(?:se|puedo|podria) )?pag|formas? de pago|metodos? de pago|spei|transferencia|mercado ?pago|stripe|a meses|mensualidades/.test(text)) {
      return info("Puedes pagar con tarjeta, Mercado Pago o transferencia SPEI. Elige <strong>50 % para empezar y 50 % a la entrega</strong>, o el total de una vez. Los datos de transferencia se muestran al elegir ese método.", "pago");
    }
  }
  if (!newRequest && !budget && !objection && !advance && !complete && !order && !(previous && (amendment || pricing))) {
    if (pricing && /web|pagina|sitio|servicios|cuanto cuesta\??$/.test(text)) {
      return info(`Para captar clientes por WhatsApp, una <strong>landing desde ${mxn(planPrice("landing"))}</strong>. Para presentar varios servicios, un <strong>sitio de hasta 5 secciones desde ${mxn(planPrice("full"))}</strong>. Puedes iniciar con el 50 %.`, "precios");
    }
    return null;
  }
  if (!newRequest && !budget && !previous && (advance || complete)) {
    return info("Puedes cubrir el total o dar un 50 % de anticipo. El otro 50 % se paga al aprobar la entrega. En el cotizador verás ambas cantidades antes de pagar.", "pago");
  }
  const keep = previous && (!newRequest || (changing && !landing && !full && !update && !project));
  const q = keep ? { ...previous, modules: [...previous.modules] }
    : shop ? base("full", ["ecommerce"]) : full ? base("full") : update ? base("update")
    : maintenance && !landing && !project ? base("maintenance") : base("landing");
  const add = (id: string, include: boolean) => {
    q.modules = q.modules.filter(m => m !== id);
    if (include) q.modules.push(id);
  };
  if (shop) {
    const remove = /(?:sin|quita|elimina) (?:la |el )?(?:tienda|carrito)/.test(text);
    if (!remove) q.plan = "full";
    add("ecommerce", !remove);
  }
  if (maintenance && q.plan !== "maintenance") add("maintenance", !/(?:sin|quita|elimina) (?:el )?mantenimiento/.test(text));
  if (payment || noPayment) add("payments", !noPayment);
  if (removeAll) q.sections = 0;
  if (extra) {
    const count = Number(extra[1]);
    q.sections = /quita|resta|retira/.test(text) ? Math.max(0, q.sections - count)
      : /suma|agrega|anade/.test(text) ? q.sections + count : count;
    if (q.sections > 10) return { content: "Para más de 10 secciones adicionales, elige la cantidad en el cotizador y revisa el total antes de continuar.", actions: [{ kind: "go", section: "configurador" }] };
  }
  if (q.plan === "maintenance" && (q.modules.length || q.sections)) return null;
  if (complete || q.plan === "maintenance") q.mode = "liquidacion";
  else if (advance || budget?.deposit || objection) q.mode = "anticipo";
  if (budget || objection) return fit(q, budget);
  return offer(q, order ? "Te dejo la propuesta lista. Revisa el desglose y elige cómo pagar en el cotizador." : undefined,
    order ? "" : q.modules.includes("ecommerce") && !q.modules.includes("payments") ? "El cobro en línea se cotiza aparte." : undefined);
}
