"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { PageIntro } from "@/components/pages/page-intro";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { Steps } from "@/components/sections/steps";
import { SpanishPageLanguage } from "@/components/seo/spanish-page-language";
import { trackEvent } from "@/lib/analytics";
import {
  DEADLINES,
  MATERIALS,
  PROJECT_TYPES,
  STYLES,
  briefingPayload,
  briefingWhatsApp,
  type Briefing,
  type PaymentTrace,
} from "@/lib/briefing";
import { WHATSAPP_URL } from "@/lib/site-nav";
import { cn } from "@/lib/utils";

export type PaymentState = "paid" | "pending" | "failed" | "unknown";

const COPY: Record<PaymentState, { title: string; lead: string }> = {
  paid: {
    title: "¡Gracias por tu confianza!",
    lead: "Tu pago quedó registrado. Ahora cuéntame de tu proyecto en este briefing para arrancar cuanto antes.",
  },
  unknown: {
    title: "¡Gracias por tu confianza!",
    lead: "Cuéntame de tu proyecto en este briefing para arrancar cuanto antes.",
  },
  pending: {
    title: "Tu pago está en proceso",
    lead: "En cuanto se confirme te aviso. Mientras, cuéntame de tu proyecto en este briefing.",
  },
  failed: {
    title: "Tu pago no se completó",
    lead: "Puedes intentarlo de nuevo desde el cotizador o escribirme por WhatsApp y lo resolvemos juntos.",
  },
};

const NEXT = [
  { title: "Reviso tu briefing", body: "Lo reviso en menos de 24 horas hábiles y te mando una propuesta detallada." },
  {
    title: "Kickoff por videollamada",
    body: "Agendamos una videollamada de arranque para ponernos de acuerdo en expectativas, tiempos y siguientes pasos.",
  },
  { title: "¡Arrancamos a construir!", body: "Empiezo el desarrollo y te mantengo al tanto con avances cada semana." },
];

const REQUIRED = {
  fullName: "Escribe tu nombre.",
  businessName: "Escribe el nombre de tu negocio.",
  phone: "Escribe tu WhatsApp para poder contactarte.",
  projectIdea: "Cuéntame al menos en una línea qué hace tu negocio.",
} as const;
type Errors = Partial<Record<keyof Briefing, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PROVIDERS: Record<string, string> = { stripe: "Stripe", mercadopago: "Mercado Pago" };

/** Lee la referencia y la pasarela con las que regresa el pago. */
function readPayment(params: URLSearchParams): PaymentTrace {
  const pick = (...keys: string[]) => keys.map((k) => params.get(k)).find(Boolean) ?? "";
  return {
    ref: pick("session_id", "payment_intent", "payment_id", "preference_id", "collection_id"),
    method:
      pick("provider", "source") ||
      (params.get("payment_intent") ? "stripe" : params.get("collection_id") ? "mercadopago" : ""),
  };
}

/** Visita a /gracias y compra con su monto (GA4). La compra se registra una
 *  sola vez por transacción: recargar la página no la duplica. */
function trackArrival(params: URLSearchParams, payment: PaymentTrace) {
  const status = params.get("status") || "";
  trackEvent("thank_you_view", { payment_status: status || "sin_estado", payment_provider: payment.method || "sin_dato" });
  if (status !== "success" && params.get("collection_status") !== "approved") return;

  const id = payment.ref || params.get("external_reference") || `bf-${Date.now()}`;
  const key = `bfd-purchase-${id}`;
  try {
    if (localStorage.getItem(key) === "1") return;
    localStorage.setItem(key, "1");
  } catch {
    /* sin almacenamiento: se registra igual */
  }
  const value = parseFloat(params.get("value") || "");
  const paid = Number.isFinite(value) && value > 0;
  trackEvent("purchase", {
    transaction_id: id,
    currency: (params.get("currency") || "MXN").toUpperCase(),
    payment_type: payment.method || "sin_dato",
    ...(paid ? { value } : {}),
    items: [{ item_id: "proyecto-web", item_name: "Proyecto web BryanF Design", quantity: 1, ...(paid ? { price: value } : {}) }],
  });
}

export function GraciasPage({ state }: { state: PaymentState }) {
  const [payment, setPayment] = useState<PaymentTrace>({ ref: "", method: "" });
  const tracked = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trace = readPayment(params);
    setPayment(trace);
    if (tracked.current) return;
    tracked.current = true;
    trackArrival(params, trace);
  }, []);

  const failed = state === "failed";
  const progress = [
    { label: "Pago", note: failed ? "No se completó" : state === "pending" ? "En proceso" : state === "paid" ? "Listo" : "", done: state === "paid", bad: failed },
    { label: "Briefing", note: "Estás aquí", current: true },
    { label: "Revisión" },
    { label: "Entrega" },
  ];

  return (
    <>
      <SpanishPageLanguage />
      <SiteHeader spanishOnly />
      <main id="main-content" tabIndex={-1} data-language="es-only">
        <PageIntro spanishOnly crumb="Briefing" title={COPY[state].title} lead={COPY[state].lead}>
          {failed && (
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
              <Link href="/crear-web" className="btn">
                Volver al cotizador
              </Link>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="link">
                <FaWhatsapp aria-hidden className="h-5 w-5" />
                Escribirme por WhatsApp
              </a>
            </div>
          )}
          <ol aria-label="Progreso del proceso" className={cn("track", failed && "mt-8")}>
            {progress.map((s) => (
              <li key={s.label} aria-current={s.current ? "step" : undefined} data-done={s.done || undefined}>
                <span className="flex items-center gap-2 font-semibold">
                  {s.done && <Check aria-hidden className="h-5 w-5 text-lime" strokeWidth={2.75} />}
                  {s.bad && <X aria-hidden className="h-5 w-5" strokeWidth={2.75} />}
                  {s.label}
                </span>
                {s.note && <span className="block text-[0.9375rem] text-muted-foreground">{s.note}</span>}
              </li>
            ))}
          </ol>
          {state === "paid" && PROVIDERS[payment.method] && (
            <p className="mt-5 text-muted-foreground">Pago hecho con {PROVIDERS[payment.method]}</p>
          )}
        </PageIntro>

        <section aria-labelledby="brief-title" className="band on-ice">
          <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="brief-title" className="display t-h2 max-w-[11ch]">
                Cuéntame de tu proyecto
              </h2>
              <p className="t-lead mt-4 max-w-[26rem] text-muted-foreground">
                Con esto armo tu sitio a tu medida y te entrego justo lo que necesitas. Te toma menos de 3 minutos.
              </p>
            </div>
            <div className="lg:col-span-8">
              <BriefingForm payment={payment} />
            </div>
          </div>
        </section>

        <section aria-labelledby="next-title" className="band on-paper">
          <div className="wrap">
            <h2 id="next-title" className="display t-h2">
              ¿Qué sigue después?
            </h2>
            <div className="mt-10">
              <Steps label="Siguientes pasos" items={NEXT} />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter spanishOnly />
    </>
  );
}

function BriefingForm({ payment }: { payment: PaymentTrace }) {
  const form = useRef<HTMLFormElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [phase, setPhase] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [waUrl, setWaUrl] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (phase === "sending") return;
    const raw = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const data = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.trim()])) as unknown as Briefing;

    const found: Errors = {};
    for (const [key, message] of Object.entries(REQUIRED) as [keyof typeof REQUIRED, string][]) {
      if (!data[key]) found[key] = message;
    }
    if (data.email && !EMAIL_RE.test(data.email)) found.email = "Revisa tu correo: debe verse como nombre@dominio.com.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setPhase("sending");
    setWaUrl(`${WHATSAPP_URL}?text=${encodeURIComponent(briefingWhatsApp(data, payment))}`);
    let ok = false;
    try {
      const res = await fetch("/api/onboarding-submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(briefingPayload(data, payment)),
      });
      ok = res.ok;
    } catch {
      /* sin conexión: se ofrece WhatsApp */
    }
    if (ok) {
      trackEvent("brief_submit", {
        project_type: data.projectType || "sin_dato",
        payment_provider: payment.method || "sin_dato",
        method: "gracias_form",
      });
    }
    setPhase(ok ? "sent" : "failed");
    window.requestAnimationFrame(() => result.current?.focus());
  }

  /** Al corregir un campo se quita su error. */
  function onInput(e: FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement).name as keyof Briefing;
    if (errors[name]) setErrors(({ [name]: _gone, ...rest }) => rest);
  }

  if (phase === "sent") {
    return (
      <div ref={result} tabIndex={-1} role="status" className="outline-none">
        <p className="display t-h3">¡Listo, recibí tu briefing!</p>
        <p className="t-lead mt-3 max-w-[34rem]">Confírmalo por WhatsApp: el mensaje ya lleva tus datos, solo falta que lo envíes.</p>
        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-navy btn-lg mt-6">
          <FaWhatsapp aria-hidden className="h-5 w-5" />
          Confirmar por WhatsApp
        </a>
      </div>
    );
  }

  const field = (name: keyof Briefing, help = false) => ({
    id: `gb-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": [errors[name] && `gb-${name}-error`, help && `gb-${name}-help`].filter(Boolean).join(" ") || undefined,
    className: "field mt-2",
  });
  const select = (name: keyof Briefing, label: string, empty: string, options: { value: string; label: string }[], wide = false) => (
    <Field name={name} label={label} wide={wide}>
      <select {...field(name)} defaultValue="">
        <option value="">{empty}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <form ref={form} onSubmit={onSubmit} onInput={onInput} noValidate className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
      <Field name="fullName" label="Nombre completo" required error={errors.fullName}>
        <input {...field("fullName")} autoComplete="name" required maxLength={200} />
      </Field>
      <Field name="businessName" label="Nombre del negocio" required error={errors.businessName}>
        <input {...field("businessName")} autoComplete="organization" required maxLength={200} />
      </Field>
      <Field name="phone" label="WhatsApp" required error={errors.phone}>
        <input {...field("phone")} type="tel" autoComplete="tel" required maxLength={40} />
      </Field>
      <Field name="email" label="Correo electrónico" error={errors.email}>
        <input {...field("email")} type="email" autoComplete="email" maxLength={200} />
      </Field>
      {select("projectType", "Tipo de proyecto", "Selecciona una opción", PROJECT_TYPES, true)}
      <Field
        name="projectIdea"
        label="Descripción del proyecto"
        required
        wide
        error={errors.projectIdea}
        help="Qué hace tu negocio, qué quieres lograr con tu sitio, a quién va dirigido y cualquier referencia visual que te guste."
      >
        <textarea {...field("projectIdea", true)} rows={5} required maxLength={3000} />
      </Field>
      <Field name="sections" label="Secciones que quieres incluir" wide help="Por ejemplo: Inicio, Servicios, Portafolio, Contacto, Blog.">
        <input {...field("sections", true)} maxLength={400} />
      </Field>
      {select("style", "Estilo visual preferido", "Selecciona un estilo", STYLES)}
      {select("deadline", "¿Cuándo necesitas el sitio?", "Sin urgencia definida", DEADLINES)}
      <Field name="references" label="URLs de referencia (opcional)" wide help="Pega aquí enlaces de sitios que te gusten.">
        <input {...field("references", true)} maxLength={1000} />
      </Field>
      {select("materials", "¿Tienes materiales listos?", "Selecciona una opción", MATERIALS, true)}
      <Field name="notes" label="Notas adicionales (opcional)" wide help="Detalles extra, restricciones técnicas o integraciones que necesites.">
        <textarea {...field("notes", true)} rows={3} maxLength={500} />
      </Field>

      <div className="sm:col-span-2">
        {phase === "failed" && (
          <div ref={result} tabIndex={-1} role="alert" className="mb-6 border-l-4 border-destructive bg-white p-4 outline-none">
            <p className="font-semibold">Tu briefing no se pudo enviar por correo.</p>
            <p className="mt-1">Lo que escribiste sigue aquí. Mándamelo por WhatsApp o inténtalo de nuevo.</p>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="link mt-1">
              <FaWhatsapp aria-hidden className="h-5 w-5" />
              Mandar mi briefing por WhatsApp
            </a>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
          <button type="submit" disabled={phase === "sending"} className="btn btn-navy btn-lg">
            {phase === "sending" ? "Enviando tu briefing…" : "Enviar mi briefing"}
          </button>
          <a
            href={`${WHATSAPP_URL}?text=${encodeURIComponent("¡Hola! Acabo de realizar mi pago. ¿Puedo hablar con el equipo?")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="link"
          >
            <FaWhatsapp aria-hidden className="h-5 w-5" />
            Prefiero platicarlo por WhatsApp
          </a>
        </div>
        <p role="status" className="sr-only">
          {phase === "sending" ? "Enviando tu briefing" : ""}
        </p>
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  help,
  error,
  required = false,
  wide = false,
  children,
}: {
  name: keyof Briefing;
  label: string;
  help?: string;
  error?: string;
  required?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0", wide && "sm:col-span-2")}>
      <label htmlFor={`gb-${name}`} className="font-semibold">
        {label}
        {required && <span className="font-normal text-muted-foreground"> (obligatorio)</span>}
      </label>
      {help && (
        <p id={`gb-${name}-help`} className="text-muted-foreground">
          {help}
        </p>
      )}
      {children}
      {error && (
        <p id={`gb-${name}-error`} className="mt-1.5 font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
