"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowDown,
  Check,
  Copy,
  Loader2,
  Mail,
  Minus,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import Image from "next/image";
import { FaWhatsapp } from "@/components/ui/wa-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { trackEvent } from "@/lib/analytics";
import { LUMINA_QUOTE_EVENT, quoteHref, type LuminaQuote } from "@/lib/lumina-actions";
import { CANONICAL_SITE_URL } from "@/lib/site-url";
import { isReducedMotionRequested } from "@/lib/motion-preference";
import { useConfiguratorInView } from "@/lib/use-configurator-in-view";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  formatMoney,
  getUsdMxnRate,
  mxnToUsd,
  type Currency,
} from "@/lib/currency";
import {
  CONFIGURATOR_MODULES as MODULE_META,
  CONFIGURATOR_PLANS as PLAN_META,
  SECTION_PRICE,
} from "@/lib/catalog";
import styles from "./configurator.module.css";

const MERCADOPAGO_BRAND = "#00B1EA";

/**
 * Tope de secciones adicionales: el mismo que aplica el servidor al recomponer
 * el precio (lib/quote.ts → normalizeSelection), para que el total mostrado
 * nunca difiera de lo que cobran Stripe o Mercado Pago.
 */
const MAX_SECTIONS = 50;

/** "1. Elige tu paquete" → "Elige tu paquete": el número va en su insignia. */
function stepText(label: string) {
  return label.replace(/^\s*\d+\s*[.)．、]\s*/, "");
}

function StepHeader({ n, label }: { n: number; label: string }) {
  return (
    <span className={styles.stepTitle}>
      <span>0{n}</span>
      {stepText(label)}
    </span>
  );
}

/**
 * Logos oficiales de cada forma de pago: el logotipo de Stripe (morado sobre
 * blanco), el de Mercado Pago (versión blanca sobre su azul) y el de BBVA
 * (azul sobre blanco). Cada uno va en una ficha del MISMO tamaño para que las
 * tres opciones se lean al mismo nivel sobre el panel oscuro, sin alterar el
 * archivo de la marca.
 */
type PayProvider = "stripe" | "mercadopago" | "transfer";

const PAY_LOGOS: Record<
  PayProvider,
  { src: string; alt: string; width: number; height: number; img: string; chip: string; chipStyle?: CSSProperties }
> = {
  stripe: {
    src: "/img/pagos/stripe.svg",
    alt: "Stripe",
    width: 512,
    height: 214,
    img: "h-[22px]",
    chip: "bg-white",
  },
  mercadopago: {
    src: "/img/pagos/mercadopago-blanco.png",
    alt: "Mercado Pago",
    width: 789,
    height: 200,
    img: "h-[19px]",
    chip: "",
    chipStyle: { backgroundColor: MERCADOPAGO_BRAND },
  },
  transfer: {
    src: "/img/BBVA_logo_2025.svg.png",
    alt: "BBVA",
    width: 960,
    height: 288,
    img: "h-[13px]",
    chip: "bg-white",
  },
};

function PayLogoChip({ provider, size = "md" }: { provider: PayProvider; size?: "sm" | "md" }) {
  const logo = PAY_LOGOS[provider];
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full",
        size === "md" ? "h-10 w-[6.5rem]" : "h-7 w-[4.75rem] [&>img]:scale-[0.72]",
        logo.chip
      )}
      style={logo.chipStyle}
    >
      <Image
        src={logo.src}
        alt={logo.alt}
        width={logo.width}
        height={logo.height}
        unoptimized
        className={cn("block w-auto", logo.img)}
      />
    </span>
  );
}

interface PayOptionButtonProps {
  provider: PayProvider;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Texto solo para lector de pantalla (p. ej. "transferencia" junto a BBVA). */
  srHint?: string;
  size?: "sm" | "md";
  "aria-expanded"?: boolean;
  "aria-controls"?: string;
}

/** Las tres formas de pago comparten este botón: mismo tamaño, mismo estilo. */
function PayOptionButton({
  provider,
  label,
  onClick,
  disabled,
  loading,
  srHint,
  size = "md",
  ...aria
}: PayOptionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...aria}
      // El nombre se lee en orden: "Pagar con Stripe (con tarjeta…)".
      aria-label={`${label} ${PAY_LOGOS[provider].alt}${srHint ? ` (${srHint})` : ""}`}
      data-pay-option={provider}
      className={cn(
        "group/pay flex w-full items-center justify-between gap-3 rounded-full bg-white/[0.07] text-left font-semibold text-white ring-1 ring-inset ring-white/15 transition-[background-color,box-shadow,transform] duration-200 hover:bg-white/[0.12] hover:ring-lime/70 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 aria-expanded:bg-white/[0.12] aria-expanded:ring-lime motion-reduce:transition-none motion-reduce:active:scale-100",
        size === "md" ? "min-h-14 py-2 pl-5 pr-2 text-[0.9375rem]" : "min-h-11 py-1.5 pl-4 pr-1.5 text-sm"
      )}
    >
      <span className="flex items-center gap-2">
        {loading && <Loader2 aria-hidden className="h-4 w-4 animate-spin text-lime" />}
        {label}
      </span>
      <PayLogoChip provider={provider} size={size} />
    </button>
  );
}

const WA_PHONE = "525663012505";
const USD_MXN_RATE = getUsdMxnRate(process.env.NEXT_PUBLIC_USD_MXN_RATE);

const BANK_VALUES = {
  banco: "BBVA Bancomer",
  titular: "Bryan Fernando López López",
  cuenta: "1534366643",
  clabe: "012180015343666431",
  swift: "BCMRMXMMPYM",
};

function getPlans(t: Dictionary) {
  return PLAN_META.map((m) => ({
    ...m,
    ...t.configurator.plans[m.id as keyof typeof t.configurator.plans],
  }));
}

function getModules(t: Dictionary) {
  return MODULE_META.map((m) => ({
    ...m,
    label: t.configurator.modules[m.id as keyof typeof t.configurator.modules],
  }));
}

function getBank(t: Dictionary) {
  return (Object.keys(BANK_VALUES) as (keyof typeof BANK_VALUES)[]).map((key) => ({
    label: t.configurator.bank[key],
    value: BANK_VALUES[key],
  }));
}

function formatMXN(value: number) {
  return formatMoney(value, "MXN");
}

const QUOTE_KEY = "bryanf_quote_v1";

const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;

type Provider = "stripe" | "mercadopago";
const PROVIDERS: Record<Provider, { endpoint: string; label: string }> = {
  stripe: { endpoint: "/api/stripe-checkout", label: "Stripe" },
  mercadopago: { endpoint: "/api/mercadopago", label: "Mercado Pago" },
};

/** Pago abierto en otra pestaña y lo que sabemos de él. */
interface Checkout {
  provider: Provider;
  label: string;
  url: string;
  /** Sesión de Stripe o referencia externa de Mercado Pago (para verificar). */
  ref: string;
  amount: number;
  currency: Currency;
  phase: "open" | "closed" | "blocked" | "checking" | "paid" | "pending" | "not_found" | "failed" | "error";
}

export function Configurator({ hideHeading = false }: { hideHeading?: boolean } = {}) {
  const { t } = useLanguage();
  const PLANS = getPlans(t);
  const MODULES = getModules(t);
  const BANK = getBank(t);

  const [planId, setPlanId] = useState<string>("full");
  const [mods, setMods] = useState<Record<string, boolean>>({});
  const [sections, setSections] = useState(0);
  const [mode, setMode] = useState<"liquidacion" | "anticipo">("liquidacion");
  const [currency, setCurrency] = useState<Currency>("MXN");
  const [restored, setRestored] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  // Pago abierto en otra pestaña: su estado y la referencia para verificarlo.
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const paymentWindowRef = useRef<Window | null>(null);
  // "Enviar cotización por correo": formulario en línea.
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailValue, setEmailValue] = useState("");
  const [emailState, setEmailState] = useState<"idle" | "sending" | "sent" | "invalid" | "failed">("idle");
  const [emailSentTo, setEmailSentTo] = useState("");
  const [status, setStatus] = useState("");
  const [transfer, setTransfer] = useState(false);
  const [copied, setCopied] = useState("");

  const plan = PLANS.find((p) => p.id === planId)!;

  // Teléfono: mientras se arma la cotización y el resumen aún no está a la
  // vista, una píldora flotante muestra el total en vivo y lleva al resumen.
  const summaryRef = useRef<HTMLDivElement>(null);
  const summaryTitleRef = useRef<HTMLParagraphElement>(null);
  const configuratorInView = useConfiguratorInView();
  const [summaryInView, setSummaryInView] = useState(false);
  useEffect(() => {
    const el = summaryRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setSummaryInView(entry.isIntersecting),
      { rootMargin: "0px 0px -18% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const showTotalDock = configuratorInView && !summaryInView;

  // Avisa a los flotantes (Lumina) que la barra del total ocupa la fila de
  // abajo en teléfono: Lumina se acomoda a su lado en vez de apartarse.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("cfg-total-dock", showTotalDock);
    return () => root.classList.remove("cfg-total-dock");
  }, [showTotalDock]);

  function goToSummary() {
    summaryRef.current?.scrollIntoView({
      behavior: isReducedMotionRequested() ? "auto" : "smooth",
      block: "start",
    });
    summaryTitleRef.current?.focus({ preventScroll: true });
  }

  // Preselección por enlace: Lumina (o cualquier CTA) puede mandar a
  // /crear-web?plan=full&modules=ecommerce,payments&sections=2 y el cotizador
  // arranca con esa configuración. El deep-link gana sobre lo guardado.
  // Retomar después: si no hay deep-link, restaura lo guardado en el dispositivo.
  // Sólo cliente (localStorage/URL no existen en SSR).
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const hasDeepLink =
        params.has("plan") || params.has("modules") || params.has("sections");
      if (hasDeepLink) {
        const p = params.get("plan");
        if (p && PLAN_META.some((x) => x.id === p)) setPlanId(p);
        const wanted = (params.get("modules") || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (wanted.length) {
          setMods(
            Object.fromEntries(
              MODULE_META.filter((m) => wanted.includes(m.id)).map((m) => [m.id, true])
            )
          );
        }
        const sec = Number(params.get("sections"));
        if (Number.isFinite(sec)) setSections(Math.max(0, Math.min(MAX_SECTIONS, Math.floor(sec))));
        const dlMode = params.get("mode");
        if (dlMode === "anticipo" || dlMode === "liquidacion") setMode(dlMode);
        const dlCur = params.get("currency");
        if (dlCur === "MXN" || dlCur === "USD") setCurrency(dlCur);
        setRestored(true);
        return;
      }
    } catch {
      /* URL no disponible */
    }
    try {
      const raw = window.localStorage.getItem(QUOTE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as Record<string, unknown>;
        if (s && typeof s === "object") {
          if (typeof s.planId === "string" && PLAN_META.some((p) => p.id === s.planId))
            setPlanId(s.planId);
          if (s.mods && typeof s.mods === "object")
            setMods(
              Object.fromEntries(
                Object.entries(s.mods as Record<string, unknown>).filter(
                  ([k, v]) => MODULE_META.some((m) => m.id === k) && typeof v === "boolean"
                )
              ) as Record<string, boolean>
            );
          const sec = Number(s.sections);
          if (Number.isFinite(sec)) setSections(Math.max(0, Math.min(MAX_SECTIONS, Math.floor(sec))));
          if (s.mode === "anticipo" || s.mode === "liquidacion") setMode(s.mode);
          if (s.currency === "MXN" || s.currency === "USD") setCurrency(s.currency);
        }
      }
    } catch {
      /* storage bloqueado o corrupto */
    }
    setRestored(true);
  }, []);

  // Lumina arma el cotizador en vivo: cuando recomienda un paquete desde el
  // chat, dispara `lumina:quote` y aquí se aplica (ya validado por ella).
  useEffect(() => {
    function onLuminaQuote(event: Event) {
      const quote = (event as CustomEvent<LuminaQuote>).detail;
      if (!quote || !PLAN_META.some((p) => p.id === quote.plan)) return;
      setPlanId(quote.plan);
      setMods(
        Object.fromEntries(
          MODULE_META.filter((m) => quote.modules.includes(m.id)).map((m) => [m.id, true])
        )
      );
      setSections(Math.max(0, Math.min(MAX_SECTIONS, Math.floor(quote.sections || 0))));
      // Negociación: Lumina puede dejarlo en 50 % de anticipo para arrancar hoy.
      if (quote.mode === "anticipo" || quote.mode === "liquidacion") setMode(quote.mode);
      trackEvent("lumina_quote", { plan: quote.plan, modules: quote.modules.join(",") });
    }
    window.addEventListener(LUMINA_QUOTE_EVENT, onLuminaQuote);
    return () => window.removeEventListener(LUMINA_QUOTE_EVENT, onLuminaQuote);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(
        QUOTE_KEY,
        JSON.stringify({ planId, mods, sections, mode, currency })
      );
    } catch {
      /* storage bloqueado */
    }
  }, [restored, planId, mods, sections, mode, currency]);

  // Cada partida vive en MXN (precio fuente); la vista y el cobro se derivan
  // según la moneda elegida, con redondeo hacia arriba por partida en USD
  // para que la suma mostrada siempre cuadre con el total mostrado.
  const items = useMemo(() => {
    const list: { source: string; price: number }[] = [
      { source: plan.name, price: plan.price },
    ];
    MODULES.forEach((m) => {
      if (mods[m.id]) list.push({ source: m.label, price: m.price });
    });
    if (sections > 0)
      list.push({
        source: t.configurator.additionalSectionsLabel(sections),
        price: sections * SECTION_PRICE,
      });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, mods, sections, t]);

  const inCurrency = (mxn: number) =>
    currency === "MXN" ? mxn : mxnToUsd(mxn, USD_MXN_RATE);
  const display = (mxn: number) => formatMoney(inCurrency(mxn), currency);

  const projectTotal = useMemo(
    () => Math.max(0, Math.round(items.reduce((a, b) => a + inCurrency(b.price), 0))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, currency]
  );
  const projectTotalMxn = useMemo(
    () => Math.max(0, Math.round(items.reduce((a, b) => a + b.price, 0))),
    [items]
  );
  const payableNow =
    mode === "anticipo" ? Math.ceil(projectTotal * 0.5) : projectTotal;
  const payableNowMxn =
    mode === "anticipo" ? Math.ceil(projectTotalMxn * 0.5) : projectTotalMxn;

  const moduleList =
    items
      .slice(1)
      .map((i) => i.source)
      .join(", ") || t.configurator.none;

  async function pay(provider: Provider) {
    const { endpoint, label } = PROVIDERS[provider];
    setLoading(label);
    setCheckout(null);
    setStatus(t.configurator.opening(label));
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monto: projectTotal,
          currency,
          modalidad: mode,
          // Selección estructurada: el servidor recompone el precio desde el
          // catálogo con esto y cobra su propio total (no el del navegador).
          selection: {
            planId,
            moduleIds: MODULES.filter((m) => mods[m.id]).map((m) => m.id),
            sections,
          },
          descripcion: `Configura tu Proyecto Web - ${plan.name}`,
          metadata: {
            flow: "fast-track",
            modules: moduleList,
            coupon: "none",
            currency,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setStatus(t.configurator.openFailed(String(data.error || res.status)));
        return;
      }
      const url = data.checkoutUrl || data.initPoint;
      if (url) {
        trackEvent("begin_checkout", {
          payment_provider: label,
          value: payableNowMxn,
          currency,
        });
        // Se conserva la referencia a la pestaña (sin `noopener`, que la
        // devolvía nula) para saber cuándo se cierra; `opener` se corta a mano.
        const win = window.open(url, "_blank");
        if (win) {
          try {
            win.opener = null;
          } catch {
            /* ventana ya en otro origen */
          }
        }
        paymentWindowRef.current = win;
        setStatus("");
        setCheckout({
          provider,
          label,
          url,
          ref: String(data.sessionId || data.externalReference || ""),
          amount: Number(data.amount) || payableNow,
          currency: (data.currency as Currency) || currency,
          phase: win ? "open" : "blocked",
        });
      } else {
        setStatus(t.configurator.noPaymentLink);
      }
    } catch {
      setStatus(t.configurator.connectionError);
    } finally {
      setLoading(null);
    }
  }

  // Cuando la pestaña de pago se cierra, el aviso "abierto en otra pestaña"
  // cambia a "¿Ya terminaste tu pago?" con Verificar / Volver a intentarlo.
  useEffect(() => {
    if (checkout?.phase !== "open") return;
    const id = window.setInterval(() => {
      if (paymentWindowRef.current?.closed) {
        setCheckout((c) => (c && c.phase === "open" ? { ...c, phase: "closed" } : c));
      }
    }, 800);
    return () => window.clearInterval(id);
  }, [checkout?.phase]);

  async function verifyPayment() {
    if (!checkout) return;
    const current = checkout;
    if (!current.ref) {
      setCheckout({ ...current, phase: "error" });
      return;
    }
    setCheckout({ ...current, phase: "checking" });
    try {
      const res = await fetch("/api/payment-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: current.provider, ref: current.ref }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        state?: "paid" | "pending" | "failed" | "not_found";
        amount?: number;
        currency?: string;
        paymentId?: string;
      };
      if (!res.ok || !data.state) {
        setCheckout({ ...current, phase: "error" });
        return;
      }
      setCheckout({ ...current, phase: data.state });
      if (data.state === "paid") {
        // El mismo destino que usa la pasarela al terminar: /gracias registra
        // la compra y abre el brief.
        const params = new URLSearchParams({
          status: "success",
          provider: current.provider,
          value: String(data.amount ?? current.amount),
          currency: (data.currency || current.currency).toUpperCase(),
        });
        if (current.provider === "stripe") params.set("session_id", current.ref);
        else {
          params.set("external_reference", current.ref);
          if (data.paymentId) params.set("payment_id", data.paymentId);
        }
        window.setTimeout(() => window.location.assign(`/gracias?${params.toString()}`), 1200);
      }
    } catch {
      setCheckout({ ...current, phase: "error" });
    }
  }

  // Solo se comparten opciones de catálogo. El enlace no hereda el correo,
  // datos del pago ni parámetros de seguimiento de la URL de la visita.
  const moduleIds = MODULES.filter((m) => mods[m.id]).map((m) => m.id);
  const quoteUrl = new URL(
    quoteHref({ plan: planId, modules: moduleIds, sections, mode }),
    CANONICAL_SITE_URL
  );
  quoteUrl.searchParams.set("currency", currency);
  const quoteKey = quoteUrl.href;

  // Al editar la cotización, conservar la dirección y permitir el reenvío.
  // Una respuesta tardía solo puede confirmar la versión que se envió.
  const emailRequest = useRef(0);
  useEffect(() => {
    emailRequest.current += 1;
    setEmailState("idle");
  }, [quoteKey]);

  async function sendQuoteEmail() {
    if (emailState === "sending") return;
    const email = emailValue.trim();
    if (!EMAIL_RE.test(email)) {
      setEmailState("invalid");
      return;
    }
    const request = ++emailRequest.current;
    setEmailState("sending");
    try {
      const res = await fetch("/api/quote-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          currency,
          modalidad: mode,
          selection: { planId, moduleIds, sections },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        trackEvent("generate_lead", { method: "quote_email", location: "precios" });
        if (request !== emailRequest.current) return;
        setEmailSentTo(email);
        setEmailState("sent");
      } else if (request === emailRequest.current) {
        setEmailState(data.error === "invalid_email" ? "invalid" : "failed");
      }
    } catch {
      if (request === emailRequest.current) setEmailState("failed");
    }
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      /* ignore */
    }
  }

  // El botón directo y el respaldo de correo comparten el mismo resumen.
  const paymentLabel = mode === "anticipo" ? t.configurator.modeAdvanceLabel : t.configurator.modeFullLabel;
  const quoteWhatsapp = `https://wa.me/${WA_PHONE}?text=${encodeURIComponent(
    [
      t.configurator.whatsappQuoteIntro,
      "",
      ...items.map((it) => `• ${it.source}: ${display(it.price)}`),
      "",
      `${t.configurator.totalProject}: ${formatMoney(projectTotal, currency)} ${currency}`,
      `${t.configurator.payNow} (${paymentLabel}): ${formatMoney(payableNow, currency)} ${currency}`,
      "",
      quoteKey,
    ].join("\n")
  )}`;
  const remaining = Math.max(0, projectTotal - payableNow);

  // La transferencia siempre es a cuenta mexicana: montos en MXN.
  const transferMsg = encodeURIComponent(
    t.configurator.whatsappTransferMsg({
      plan: plan.name,
      modules: moduleList,
      mode: mode === "anticipo" ? t.configurator.modeAdvanceLabel : t.configurator.modeFullLabel,
      total: formatMXN(projectTotalMxn),
      payNow: formatMXN(payableNowMxn),
    })
  );

  return (
    <section
      id="configurador"
      aria-label={hideHeading ? t.configurator.eyebrow : t.configurator.title}
      className={styles.configurator}
    >
      {!hideHeading && (
        <div className={styles.heading} data-fx="up">
          <div>
            <p className={styles.kicker}>{t.configurator.eyebrow}</p>
            <h2 className={styles.headline}>{t.configurator.title}</h2>
          </div>
          <p className={styles.subtitle}>{t.configurator.subtitle}</p>
        </div>
      )}

      <div className={styles.layout}>
        <div className={styles.steps}>
          <fieldset data-fx="up">
            <legend><StepHeader n={1} label={t.configurator.step1} /></legend>
            <div className={styles.plans}>
              {PLANS.map((p) => (
                <label key={p.id} className={styles.plan}>
                  <input
                    type="radio"
                    name="configurator-plan"
                    value={p.id}
                    checked={p.id === planId}
                    onChange={() => setPlanId(p.id)}
                    className="sr-only"
                    aria-describedby={p.id === planId ? "selected-plan-details" : undefined}
                  />
                  <span className={styles.indicator} aria-hidden>
                    <Check size={15} strokeWidth={3} />
                  </span>
                  <span>{p.name}</span>
                  <span className={styles.price}>
                    {display(p.price)} <small>{currency}</small>
                  </span>
                </label>
              ))}
            </div>
            <div className={styles.details} id="selected-plan-details" aria-live="polite">
              <p>{plan.desc}</p>
              <ul key={plan.id} aria-label={t.configurator.includesLabel}>
                {plan.includes.map((item) => (
                  <li key={item}>
                    <Check aria-hidden size={16} strokeWidth={2.5} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </fieldset>

          <fieldset data-fx="up">
            <legend><StepHeader n={2} label={t.configurator.step2} /></legend>
            {MODULES.map((m) => (
              <label key={m.id} className={styles.extra}>
                <span className={styles.extraLabel}>
                  {m.label}
                  <span>+{display(m.price)}</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={!!mods[m.id]}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    setMods((s) => ({ ...s, [m.id]: enabled }));
                  }}
                  className="sr-only"
                />
                <span className={styles.switch} aria-hidden />
              </label>
            ))}

            <div className={styles.extra}>
              <span className={styles.extraLabel}>
                {t.configurator.extraSections}
                <span>+{display(SECTION_PRICE)} · {t.configurator.perUnit}</span>
              </span>
              <span className={styles.counter}>
                <button
                  type="button"
                  onClick={() => setSections((n) => Math.max(0, n - 1))}
                  disabled={sections <= 0}
                  aria-label={t.configurator.removeSection}
                >
                  <Minus aria-hidden size={16} strokeWidth={2.5} />
                </button>
                <span
                  className="display-title w-9 text-center text-2xl tabular-nums"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {sections}
                </span>
                <button
                  type="button"
                  onClick={() => setSections((n) => Math.min(MAX_SECTIONS, n + 1))}
                  disabled={sections >= MAX_SECTIONS}
                  aria-label={t.configurator.addSection}
                >
                  <Plus aria-hidden size={16} strokeWidth={2.5} />
                </button>
              </span>
            </div>
          </fieldset>

          <fieldset id="pago" data-fx="up">
            <legend><StepHeader n={3} label={t.configurator.step3} /></legend>
            <div className={styles.segmented}>
              {([
                { v: "liquidacion", label: t.configurator.paymentFull },
                { v: "anticipo", label: t.configurator.paymentAdvance },
              ] as const).map((o) => (
                <label key={o.v}>
                  <input
                    type="radio"
                    name="payment-mode"
                    value={o.v}
                    checked={mode === o.v}
                    onChange={() => setMode(o.v)}
                    className="sr-only"
                  />
                  {o.label.replace(" %", "\u00a0%")}
                </label>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 px-1 text-xs font-semibold text-muted-foreground">
                  {t.configurator.currencyLabel}
                </p>
                <div
                  role="group"
                  aria-label={t.configurator.currencyLabel}
                  className={cn(styles.segmented, styles.currency)}
                >
                  {(["MXN", "USD"] as Currency[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={currency === c}
                      onClick={() => setCurrency(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className={styles.askLumina}
                onClick={() => window.dispatchEvent(new CustomEvent("lumina:open"))}
              >
                <Image src="/img/lumina/v2/avatar/normal.webp" width={36} height={36} alt="" />
                {t.v2.lumina.cta}
              </button>
              {currency === "USD" && (
                <p className="flex items-start gap-2 px-1 text-[0.9375rem] leading-snug text-muted-foreground sm:text-sm">
                  <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-lime-deep" />
                  {t.configurator.currencyNote(String(USD_MXN_RATE))}
                </p>
              )}
            </div>
          </fieldset>
        </div>

        <div className="min-w-0" data-fx="up">
          <div ref={summaryRef} id="cotizador-resumen" className={cn("panel-ink", styles.summary)}>
            <div className={styles.receipt}>
              <div className={styles.summaryHeading}>
                <p ref={summaryTitleRef} tabIndex={-1}>
                  {t.configurator.summary}
                </p>
                <span>{currency}</span>
              </div>
              <ul className={styles.lines}>
                {items.map((item) => (
                  <li key={item.source}>
                    <span>{item.source}</span>
                    <strong>{display(item.price)}</strong>
                  </li>
                ))}
                <li>
                  <span>{t.configurator.totalProject}</span>
                  <strong>{formatMoney(projectTotal, currency)}</strong>
                </li>
              </ul>
              <div className={styles.payment} aria-live="polite" aria-atomic="true">
                <p>{t.configurator.payNow} · {paymentLabel}</p>
                <p key={`${payableNow}-${currency}`} className={styles.amount}>
                  {formatMoney(payableNow, currency)}
                </p>
                {currency === "USD" && (
                  <p className="text-sm text-white/70">≈ {formatMXN(payableNowMxn)}</p>
                )}
                <p>
                  {mode === "anticipo"
                    ? t.configurator.todayAdvance(formatMoney(payableNow, currency), formatMoney(remaining, currency))
                    : t.configurator.todayFull(formatMoney(payableNow, currency))}
                </p>
              </div>
            </div>

            <div className="relative flex min-w-0 flex-col gap-3">
              <div className="relative flex flex-col gap-2.5" role="group" aria-label={t.configurator.payNow}>
                <PayOptionButton
                  provider="stripe"
                  label={t.configurator.payWith}
                  onClick={() => pay("stripe")}
                  disabled={!!loading || projectTotal <= 0}
                  loading={loading === "Stripe"}
                  srHint={t.configurator.payPrimaryNote}
                />
                <PayOptionButton
                  provider="mercadopago"
                  label={t.configurator.payWith}
                  onClick={() => pay("mercadopago")}
                  disabled={!!loading || projectTotal <= 0}
                  loading={loading === "Mercado Pago"}
                />
                <PayOptionButton
                  provider="transfer"
                  label={t.configurator.payWith}
                  onClick={() => setTransfer((prev) => !prev)}
                  srHint={t.configurator.payAltTransfer}
                  aria-expanded={transfer}
                  aria-controls="bank-transfer-details"
                />
              </div>

              {status && (
                <p
                  className="relative flex items-start gap-2.5 rounded-inner bg-white/[0.07] px-4 py-3 text-sm leading-snug text-white/85"
                  role="status"
                >
                  <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-lime" />
                  {status}
                </p>
              )}

              {/* El pago abierto en otra pestaña: se puede verificar, reintentar
                  o descartar, y cambia solo cuando esa pestaña se cierra. */}
              {checkout && (
                <div
                  role="status"
                  aria-live="polite"
                  className="relative flex flex-col gap-3 rounded-inner bg-white/[0.07] p-4 pr-12 text-sm leading-snug text-white/85 ring-1 ring-inset ring-white/10"
                >
                  <button
                    type="button"
                    onClick={() => setCheckout(null)}
                    aria-label={t.configurator.dismissNotice}
                    className="absolute right-1 top-1 grid size-11 place-items-center rounded-full text-white/60 transition-colors hover:text-white"
                  >
                    <X aria-hidden className="h-4 w-4" />
                  </button>
                  <p className="flex items-start gap-2.5">
                    {checkout.phase === "checking" ? (
                      <Loader2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-lime" />
                    ) : (
                      <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-lime" />
                    )}
                    <span>
                      {checkout.phase === "open" && (
                        <>
                          {t.configurator.checkoutOpen(checkout.label)} {t.configurator.checkoutDone}
                        </>
                      )}
                      {checkout.phase === "closed" && t.configurator.checkoutDone}
                      {checkout.phase === "blocked" && t.configurator.popupBlocked}
                      {checkout.phase === "checking" && t.configurator.checkingPayment}
                      {checkout.phase === "paid" && t.configurator.paymentConfirmed}
                      {checkout.phase === "pending" && t.configurator.paymentPending}
                      {checkout.phase === "not_found" && t.configurator.paymentNotFound}
                      {checkout.phase === "failed" && t.configurator.paymentFailed}
                      {checkout.phase === "error" && t.configurator.verifyError}
                    </span>
                  </p>
                  {checkout.phase === "blocked" ? (
                    <Button asChild size="sm" className="self-start">
                      <a href={checkout.url} target="_blank" rel="noopener noreferrer">
                        {t.configurator.openPayment}
                      </a>
                    </Button>
                  ) : checkout.phase !== "paid" && checkout.phase !== "checking" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={verifyPayment} className="bg-lime text-ink">
                        {t.configurator.verifyPayment}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => pay(checkout.provider)}
                        disabled={!!loading}
                        className="border-white/25 text-white hover:border-white/60"
                      >
                        {t.configurator.retryPayment}
                      </Button>
                      {checkout.phase === "error" && (
                        <Button asChild size="sm" variant="ghost" className="text-white/85 hover:text-white">
                          <a href={`https://wa.me/${WA_PHONE}`} target="_blank" rel="noopener noreferrer">
                            <FaWhatsapp aria-hidden className="h-4 w-4" />
                            WhatsApp
                          </a>
                        </Button>
                      )}
                    </div>
                  ) : null}
                </div>
              )}

              {/* Datos para transferencia. */}
              {transfer && (
                <div
                  id="bank-transfer-details"
                  className="relative flex flex-col rounded-card bg-white/[0.05] p-4 ring-1 ring-inset ring-white/10 sm:p-5"
                >
                  <p className="mb-2 text-[0.9375rem] leading-snug text-white/75 sm:text-sm">
                    {t.configurator.transferInstructions(formatMXN(payableNowMxn))}
                  </p>
                  {BANK.map((b) => (
                    <div
                      key={b.label}
                      className="flex items-center gap-3 border-b border-white/10 py-2 last:border-0"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-white/55">{b.label}</span>
                        <span className="block break-words text-[0.9375rem] font-bold tabular-nums tracking-[0.01em] text-white">
                          {b.value}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => copy(b.value, b.label)}
                        className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-lime hover:text-ink"
                        aria-label={t.configurator.copyLabel(b.label)}
                      >
                        {copied === b.label ? (
                          <Check className="h-4 w-4 text-lime" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  ))}
                  <div className="mt-3 flex flex-col gap-2">
                    <Button asChild className="h-auto min-h-12 w-full whitespace-normal py-2 text-center leading-tight">
                      <a
                        href={`https://wa.me/${WA_PHONE}?text=${transferMsg}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent("begin_checkout", {
                            payment_provider: "bank_transfer",
                            value: payableNowMxn,
                            currency,
                          })
                        }
                      >
                        <FaWhatsapp className="h-4 w-4" />
                        {t.configurator.sendWhatsapp}
                      </a>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="h-auto min-h-12 w-full whitespace-normal py-2 text-center leading-tight"
                    >
                      <a href="mailto:bryanf@bryanfdesign.com?subject=Comprobante%20de%20transferencia%20-%20BryanF%20Design">
                        {t.configurator.sendEmail}
                      </a>
                    </Button>
                  </div>
                  {/* Quien ve una CLABE puede preferir arrancar hoy con tarjeta. */}
                  <div className="mt-4 flex flex-col gap-2.5 border-t border-dashed border-white/15 pt-4">
                    <p className="text-pretty text-sm leading-snug text-white/80">{t.configurator.transferAlt}</p>
                    <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1">
                      <PayOptionButton
                        provider="stripe"
                        size="sm"
                        label={t.configurator.payWith}
                        onClick={() => pay("stripe")}
                        disabled={!!loading}
                        loading={loading === "Stripe"}
                        srHint={t.configurator.payPrimaryNote}
                      />
                      <PayOptionButton
                        provider="mercadopago"
                        size="sm"
                        label={t.configurator.payWith}
                        onClick={() => pay("mercadopago")}
                        disabled={!!loading}
                        loading={loading === "Mercado Pago"}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Enviar por WhatsApp: el resumen completo va prellenado. */}
              <Button
                asChild
                variant="ghost"
                className="h-auto min-h-12 w-full py-2 text-white hover:bg-white/[0.06] hover:text-white"
              >
                <a
                  href={quoteWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track-service={`configurador_${plan.id}`}
                >
                  <FaWhatsapp aria-hidden className="h-4 w-4 text-lime" />
                  <span className="min-w-0 whitespace-normal text-center leading-tight">{t.configurator.sendQuoteWhatsapp}</span>
                </a>
              </Button>

              {/* Enviar la cotización por correo: pide el correo y confirma. */}
              <div className="relative flex flex-col gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEmailOpen((v) => !v);
                    if (emailState !== "sending") setEmailState("idle");
                  }}
                  aria-expanded={emailOpen}
                  aria-controls="quote-email-form"
                  disabled={projectTotal <= 0}
                  className="h-auto min-h-12 w-full py-2 text-white/80 hover:bg-white/[0.06] hover:text-white"
                >
                  <Mail className="h-4 w-4" />
                  <span className="min-w-0 whitespace-normal text-center leading-tight">{t.configurator.emailQuote}</span>
                </Button>
                {emailOpen && (
                  <form
                    id="quote-email-form"
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendQuoteEmail();
                    }}
                    className="flex flex-col gap-2 rounded-inner bg-white/[0.06] p-3 ring-1 ring-inset ring-white/10"
                  >
                    {emailState === "sent" ? (
                      <p role="status" className="flex items-start gap-2.5 px-1 py-1 text-sm leading-snug text-white">
                        <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                        {t.configurator.emailSent(emailSentTo)}
                      </p>
                    ) : (
                      <>
                        <label htmlFor="quote-email" className="px-1 text-xs font-semibold text-white/65">
                          {t.configurator.emailLabel}
                        </label>
                        <div className="flex items-center gap-1 rounded-full bg-white p-1 pl-4">
                          <input
                            id="quote-email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            disabled={emailState === "sending"}
                            value={emailValue}
                            onChange={(e) => {
                              setEmailValue(e.target.value);
                              if (emailState === "invalid" || emailState === "failed") setEmailState("idle");
                            }}
                            placeholder={t.configurator.emailPlaceholder}
                            aria-invalid={emailState === "invalid"}
                            aria-describedby={emailState === "invalid" || emailState === "failed" ? "quote-email-status" : undefined}
                            className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink/50 sm:text-[0.9375rem]"
                          />
                          <Button type="submit" size="sm" variant="ink" disabled={emailState === "sending"} className="h-11 shrink-0 px-4">
                            {emailState === "sending" ? (
                              <>
                                <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                                {t.configurator.emailSending}
                              </>
                            ) : (
                              t.configurator.emailSend
                            )}
                          </Button>
                        </div>
                        {emailState === "invalid" && (
                          <p id="quote-email-status" role="alert" className="px-1 text-sm text-white/85">
                            {t.configurator.emailInvalid}
                          </p>
                        )}
                        {emailState === "failed" && (
                          <div id="quote-email-status" role="alert" className="flex flex-col gap-2 px-1 text-sm text-white/85">
                            <p>{t.configurator.emailFailed}</p>
                            <Button asChild size="sm" className="self-start bg-lime text-ink">
                              <a href={quoteWhatsapp} target="_blank" rel="noopener noreferrer">
                                <FaWhatsapp aria-hidden className="h-4 w-4" />
                                {t.configurator.emailWhatsapp}
                              </a>
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </form>
                )}
              </div>

              <p className="relative px-2 text-center text-xs leading-relaxed text-white/60">
                <ShieldCheck aria-hidden className="-mt-0.5 mr-1.5 inline h-4 w-4 text-lime" />
                {t.configurator.securePaymentPrefix}{" "}
                <a
                  href="/terminos"
                  className="rounded-sm py-3 underline underline-offset-2 transition-colors hover:text-lime"
                >
                  {t.configurator.terms}
                </a>{" "}
                {t.configurator.and}{" "}
                <a
                  href="/privacidad"
                  className="rounded-sm py-3 underline underline-offset-2 transition-colors hover:text-lime"
                >
                  {t.configurator.privacyNotice}
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Teléfono: el total en vivo, flotando en la fila de los botones
          flotantes: entre la pestaña de accesibilidad (izquierda) y el botón
          de Lumina (derecha), que se queda para resolver dudas de compra.
          WhatsApp se aparta dentro del cotizador. Se va cuando el resumen
          ya se ve. */}
      <div
        className={cn(
          "fab-slot fixed bottom-[var(--fab-edge)] left-[calc(1.75rem+var(--fab-gap))] right-[calc(0.75rem+var(--fab-size)+var(--fab-gap))] z-[118] motion-reduce:transition-none sm:hidden",
          showTotalDock
            ? "visible translate-y-0 opacity-100"
            : "pointer-events-none invisible translate-y-4 opacity-0"
        )}
      >
        <button
          type="button"
          onClick={goToSummary}
          className="flex h-[var(--fab-size)] w-full items-center gap-3 rounded-full bg-ink pl-5 pr-1.5 text-left text-white shadow-float ring-1 ring-white/10 transition-transform active:scale-[0.98]"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold leading-tight text-white/65">
              {mode === "anticipo" ? t.configurator.modeAdvanceLabel : t.configurator.modeFullLabel}
            </span>
            <span
              key={`${payableNow}-${currency}`}
              className="block text-lg font-bold leading-tight tabular-nums text-lime duration-300 animate-in fade-in-0 zoom-in-90 motion-reduce:animate-none"
            >
              {formatMoney(payableNow, currency)}
              <span className="text-xs font-semibold text-white/55"> {currency}</span>
            </span>
          </span>
          <span className="sr-only">{t.configurator.viewSummary}</span>
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full bg-lime text-ink"
          >
            <ArrowDown className="h-4 w-4" strokeWidth={2.5} />
          </span>
        </button>
      </div>
    </section>
  );
}
