/**
 * Briefing posterior al pago (/gracias): opciones del formulario y los dos
 * textos que salen de él (correo por la API y mensaje de WhatsApp).
 */
export interface Briefing {
  fullName: string;
  businessName: string;
  phone: string;
  email: string;
  projectType: string;
  projectIdea: string;
  sections: string;
  style: string;
  deadline: string;
  references: string;
  materials: string;
  notes: string;
}

export interface PaymentTrace {
  ref: string;
  method: string;
}

export const PROJECT_TYPES = [
  { value: "landing", label: "Landing page / Página de ventas" },
  { value: "corporate", label: "Sitio web corporativo" },
  { value: "ecommerce", label: "Tienda en línea (e-commerce)" },
  { value: "portfolio", label: "Portafolio / Branding" },
  { value: "wordpress", label: "Blog o CMS (WordPress)" },
  { value: "custom", label: "Plataforma a medida" },
];
export const STYLES = [
  { value: "dark-premium", label: "Oscuro / Premium" },
  { value: "light-clean", label: "Limpio y minimalista (claro)" },
  { value: "bold-colorful", label: "Llamativo y colorido" },
  { value: "corporate", label: "Corporativo / Formal" },
  { value: "playful", label: "Moderno y juguetón" },
];
export const DEADLINES = [
  { value: "asap", label: "Lo antes posible (urgente)" },
  { value: "2weeks", label: "En 2 semanas" },
  { value: "1month", label: "En 1 mes" },
  { value: "flexible", label: "Soy flexible con el tiempo" },
];
export const MATERIALS = [
  { value: "all", label: "Sí, tengo logo, textos e imágenes listas" },
  { value: "partial", label: "Tengo algunas cosas, necesito ayuda con otras" },
  { value: "none", label: "Aún no tengo nada, necesito orientación completa" },
];

const labelOf = (options: { value: string; label: string }[], value: string) =>
  options.find((o) => o.value === value)?.label ?? "";

/** Cuerpo para `/api/onboarding-submit`, con los nombres que la API exige.
 *  Lo que no tiene campo propio en el correo viaja en la descripción. */
export function briefingPayload(b: Briefing, payment: PaymentTrace) {
  const extras = [
    ["Secciones", b.sections],
    ["Estilo", labelOf(STYLES, b.style)],
    ["Plazo", labelOf(DEADLINES, b.deadline)],
    ["Materiales", labelOf(MATERIALS, b.materials)],
    ["Notas", b.notes],
    ["Ref. pago", payment.ref],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`);

  return {
    action: "gracias-briefing",
    source: "gracias-page",
    paymentRef: payment.ref,
    paymentMethod: payment.method,
    payment: { method: payment.method || "sin dato" },
    form: {
      ...b,
      contactPhone: b.phone,
      contactEmail: b.email,
      services: labelOf(PROJECT_TYPES, b.projectType),
      projectBrief: [b.projectIdea, ...extras].join(" | "),
    },
  };
}

export function briefingWhatsApp(b: Briefing, payment: PaymentTrace) {
  const or = (v: string, empty = "Sin dato") => v || empty;
  return [
    "*🎉 NUEVO BRIEFING - BRYANF DESIGN*",
    "",
    `*Nombre:* ${or(b.fullName)}`,
    `*Negocio:* ${or(b.businessName)}`,
    `*WhatsApp:* ${or(b.phone)}`,
    `*Correo:* ${or(b.email)}`,
    `*Tipo de proyecto:* ${or(labelOf(PROJECT_TYPES, b.projectType))}`,
    `*Estilo:* ${or(labelOf(STYLES, b.style))}`,
    `*Plazo:* ${or(labelOf(DEADLINES, b.deadline))}`,
    `*Materiales:* ${or(labelOf(MATERIALS, b.materials))}`,
    "",
    "*Descripción:*",
    or(b.projectIdea),
    "",
    `*Secciones:* ${or(b.sections)}`,
    `*Referencias:* ${or(b.references, "Sin referencias")}`,
    `*Notas:* ${or(b.notes, "Sin notas")}`,
    ...(payment.ref || payment.method ? [""] : []),
    ...(payment.ref ? [`*Ref. pago:* ${payment.ref}`] : []),
    ...(payment.method ? [`*Plataforma pago:* ${payment.method}`] : []),
  ].join("\n");
}
