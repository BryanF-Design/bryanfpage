"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDown, Check, Copy, Loader2, Mail, Minus, Plus, X } from "lucide-react";
import Image from "next/image";
import { FaWhatsapp } from "react-icons/fa";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { trackEvent } from "@/lib/analytics";
import { LUMINA_QUOTE_EVENT, type LuminaQuote } from "@/lib/lumina-actions";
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

/**
 * Tope de secciones adicionales: el mismo que aplica el servidor al recomponer
 * el precio (lib/quote.ts → normalizeSelection), para que el total mostrado
 * nunca difiera de lo que cobran Stripe o Mercado Pago.
 */
const MAX_SECTIONS = 50;

/** "1. Elige tu paquete" → "Elige tu paquete": el número va aparte, grande. */
function stepText(label: string) {
  return label.replace(/^\s*\d+\s*[.)．、]\s*/, "");
}

/** Un paso: la cifra a la izquierda y su decisión a la derecha. */
function Step({ n, id, label, children }: { n: number; id: string; label: string; children: ReactNode }) {
  return (
    <div className="cfg-step">
      <span aria-hidden className="display-hit cfg-step__n">
        {n}
      </span>
      <div className="min-w-0">
        <h3 id={id} className="display-title t-h3 flex min-h-11 items-center">
          {stepText(label)}
        </h3>
        <div className="mt-3">{children}</div>
      </div>
    </div>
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
    chipStyle: { backgroundColor: "#00B1EA" },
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
        "grid shrink-0 place-items-center rounded-[4px]",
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
      className={cn("pay-row", size === "md" ? "min-h-14" : "min-h-12 text-[0.9375rem]")}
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

export function Configurator({
  hideHeading = false,
}: {
  /** En /crear-web el título de la página ya hace de encabezado. */
  hideHeading?: boolean;
} = {}) {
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

  async function sendQuoteEmail() {
    const email = emailValue.trim();
    if (!EMAIL_RE.test(email)) {
      setEmailState("invalid");
      return;
    }
    setEmailState("sending");
    try {
      const res = await fetch("/api/quote-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          currency,
          modalidad: mode,
          selection: {
            planId,
            moduleIds: MODULES.filter((m) => mods[m.id]).map((m) => m.id),
            sections,
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setEmailSentTo(email);
        setEmailState("sent");
        trackEvent("generate_lead", { method: "quote_email", location: "precios" });
      } else {
        setEmailState(data.error === "invalid_email" ? "invalid" : "failed");
      }
    } catch {
      setEmailState("failed");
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

  // Respaldo si el correo no sale: la misma cotización por WhatsApp.
  const quoteWhatsapp = `https://wa.me/${WA_PHONE}?text=${encodeURIComponent(
    [
      t.configurator.whatsappQuoteIntro,
      "",
      ...items.map((it) => `• ${it.source}: ${display(it.price)}`),
      "",
      `${t.configurator.totalProject}: ${formatMoney(projectTotal, currency)}`,
      `${t.configurator.payNow}: ${formatMoney(payableNow, currency)}`,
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

  const closedDock = !showTotalDock;

  return (
    <section
      id="precios"
      // Sin encabezado propio (/crear-web), la sección toma el nombre corto.
      aria-label={hideHeading ? t.configurator.eyebrow : t.configurator.title}
      className="cfg on-ice"
    >
      <div className="wrap cfg__grid">
        {/* Las tres decisiones. */}
        <div className="cfg__form">
          {hideHeading ? (
            <h2 className="sr-only">{t.configurator.eyebrow}</h2>
          ) : (
            <div className="mb-10 lg:mb-14">
              <h2 className="display t-h2 max-w-[13ch]">{t.configurator.title}</h2>
              <p className="t-lead mt-4 max-w-[36rem] text-muted-foreground">{t.configurator.subtitle}</p>
            </div>
          )}

          <Step n={1} id="configurator-plan-label" label={t.configurator.step1}>
            {/* Elección única: radios nativos (flechas del teclado incluidas). */}
            <div role="radiogroup" aria-labelledby="configurator-plan-label" className="border-t border-border">
              {PLANS.map((p) => (
                <label key={p.id} className="plan-row">
                  <input
                    type="radio"
                    name="configurator-plan"
                    value={p.id}
                    checked={p.id === planId}
                    onChange={() => setPlanId(p.id)}
                    className="sr-only"
                  />
                  <span aria-hidden className="plan-row__mark">
                    <Check className="h-4 w-4" strokeWidth={3.5} />
                  </span>
                  <span className="min-w-0">
                    <span className="display-title t-h4 block">{p.name}</span>
                    <span className="block text-[1rem] leading-snug">{p.desc}</span>
                  </span>
                  <span className="display plan-row__price">{display(p.price)}</span>
                </label>
              ))}
            </div>
          </Step>

          <Step n={2} id="configurator-modules-label" label={t.configurator.step2}>
            <div role="group" aria-labelledby="configurator-modules-label" className="border-t border-border">
              {MODULES.map((m) => (
                <label key={m.id} className="mod-row cursor-pointer">
                  <span className="min-w-0 flex-1 font-semibold leading-snug">{m.label}</span>
                  <span className="shrink-0 font-semibold">+{display(m.price)}</span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={!!mods[m.id]}
                    onChange={(e) => setMods((s) => ({ ...s, [m.id]: e.target.checked }))}
                    className="peer sr-only"
                  />
                  <span aria-hidden className="switch">
                    <span />
                  </span>
                </label>
              ))}
              <div className="mod-row flex-wrap">
                <span className="min-w-0 grow basis-[9rem]">
                  <span className="block font-semibold leading-snug">{t.configurator.extraSections}</span>
                  <span className="block text-muted-foreground">
                    +{display(SECTION_PRICE)} {t.configurator.perUnit}
                  </span>
                </span>
                <span className="ml-auto flex items-center">
                  <button
                    type="button"
                    onClick={() => setSections((n) => Math.max(0, n - 1))}
                    disabled={sections <= 0}
                    className="count-btn"
                    aria-label={t.configurator.removeSection}
                  >
                    <Minus aria-hidden className="h-5 w-5" strokeWidth={2.5} />
                  </button>
                  <span className="display-title w-12 text-center text-2xl" aria-live="polite" aria-atomic="true">
                    {sections}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSections((n) => Math.min(MAX_SECTIONS, n + 1))}
                    disabled={sections >= MAX_SECTIONS}
                    className="count-btn"
                    aria-label={t.configurator.addSection}
                  >
                    <Plus aria-hidden className="h-5 w-5" strokeWidth={2.5} />
                  </button>
                </span>
              </div>
            </div>
          </Step>

          <Step n={3} id="configurator-payment-label" label={t.configurator.step3}>
            <div role="radiogroup" aria-labelledby="configurator-payment-label" className="pick">
              {[
                { v: "liquidacion", label: t.configurator.paymentFull },
                { v: "anticipo", label: t.configurator.paymentAdvance },
              ].map((o) => (
                <label key={o.v} className="pick__item">
                  <input
                    type="radio"
                    name="payment-mode"
                    value={o.v}
                    checked={mode === o.v}
                    onChange={() => setMode(o.v as "liquidacion" | "anticipo")}
                    className="sr-only"
                  />
                  {o.label}
                </label>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <span id="currency-label" className="font-semibold">
                {t.configurator.currencyLabel}
              </span>
              <div role="group" aria-labelledby="currency-label" className="pick pick--fit">
                {(["MXN", "USD"] as Currency[]).map((c) => (
                  <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)} className="pick__item">
                    {c}
                  </button>
                ))}
              </div>
            </div>
            {currency === "USD" && (
              <p className="mt-3 max-w-[34rem] text-muted-foreground">{t.configurator.currencyNote(String(USD_MXN_RATE))}</p>
            )}
          </Step>
        </div>

        {/* El resumen: plano marino que llega al borde, con el total en lima. */}
        <div className="cfg__sum on-navy">
          <div ref={summaryRef} id="cotizador-resumen" className="cfg__sticky">
            <p ref={summaryTitleRef} tabIndex={-1} className="display t-h3 outline-none">
              {t.configurator.summary}
            </p>

            <ul className="mt-3 border-t border-border">
              {items.map((it, i) => (
                <li key={i} className="flex items-baseline justify-between gap-4 border-b border-border py-2.5">
                  <span className="min-w-0 leading-snug">{it.source}</span>
                  <span className="shrink-0 font-semibold">{display(it.price)}</span>
                </li>
              ))}
              <li className="flex items-baseline justify-between gap-4 py-2.5 font-semibold">
                <span>{t.configurator.totalProject}</span>
                <span className="shrink-0">{formatMoney(projectTotal, currency)}</span>
              </li>
            </ul>

            <div className="mt-3">
              <p className="slash-list font-semibold">
                <span>{t.configurator.payNow}</span>
                <span>{mode === "anticipo" ? t.configurator.modeAdvanceLabel : t.configurator.modeFullLabel}</span>
              </p>
              <p className="display-hit cfg__total">
                {formatMoney(payableNow, currency)} <span className="cfg__currency">{currency}</span>
              </p>
              {currency === "USD" && <p className="mt-2">≈ {formatMXN(payableNowMxn)}</p>}
              {/* Qué pasa con el resto: cuándo se paga y qué lo dispara. */}
              <p className="mt-3 text-pretty text-[1rem] leading-snug text-muted-foreground">
                {mode === "anticipo"
                  ? t.configurator.todayAdvance(formatMoney(payableNow, currency), formatMoney(remaining, currency))
                  : t.configurator.todayFull(formatMoney(payableNow, currency))}
              </p>
            </div>

            {/* Las tres formas de pago van al mismo nivel, sin jerarquía. */}
            <div className="mt-6 flex flex-col gap-2" role="group" aria-label={t.configurator.payNow}>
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
              <p className="cfg__note" role="status">
                {status}
              </p>
            )}

            {/* El pago abierto en otra pestaña: se puede verificar, reintentar
                o descartar, y cambia solo cuando esa pestaña se cierra. */}
            {checkout && (
              <div role="status" aria-live="polite" className="cfg__note relative flex flex-col gap-3 pr-12">
                <button
                  type="button"
                  onClick={() => setCheckout(null)}
                  aria-label={t.configurator.dismissNotice}
                  className="absolute right-0 top-0 grid size-11 place-items-center"
                >
                  <X aria-hidden className="h-5 w-5" />
                </button>
                <p className="flex items-start gap-2.5">
                  {checkout.phase === "checking" && <Loader2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-lime" />}
                  {checkout.phase === "paid" && <Check aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-lime" />}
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
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Button size="sm" onClick={verifyPayment}>
                      {t.configurator.verifyPayment}
                    </Button>
                    <button type="button" onClick={() => pay(checkout.provider)} disabled={!!loading} className="link">
                      {t.configurator.retryPayment}
                    </button>
                    {checkout.phase === "error" && (
                      <a href={`https://wa.me/${WA_PHONE}`} target="_blank" rel="noopener noreferrer" className="link">
                        <FaWhatsapp aria-hidden className="h-5 w-5" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                ) : null}
              </div>
            )}

            {/* Datos para transferencia. */}
            {transfer && (
              <div id="bank-transfer-details" className="mt-3 border-t border-border pt-4">
                <p>{t.configurator.transferInstructions(formatMXN(payableNowMxn))}</p>
                <dl className="mt-2">
                  {BANK.map((b) => (
                    <div key={b.label} className="flex items-center gap-3 border-b border-border py-1.5">
                      <div className="min-w-0 flex-1">
                        <dt className="text-[0.9375rem] text-muted-foreground">{b.label}</dt>
                        <dd className="break-words font-semibold">{b.value}</dd>
                      </div>
                      <button
                        type="button"
                        onClick={() => copy(b.value, b.label)}
                        className="icon-box shrink-0 hover:bg-white/10"
                        aria-label={t.configurator.copyLabel(b.label)}
                      >
                        {copied === b.label ? <Check aria-hidden className="h-5 w-5 text-lime" /> : <Copy aria-hidden className="h-5 w-5" />}
                      </button>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-col items-start gap-1">
                  <Button asChild className="w-full">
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
                      <FaWhatsapp aria-hidden className="h-5 w-5 shrink-0" />
                      {t.configurator.sendWhatsapp}
                    </a>
                  </Button>
                  <a href="mailto:bryanf@bryanfdesign.com?subject=Comprobante%20de%20transferencia%20-%20BryanF%20Design" className="link">
                    {t.configurator.sendEmail}
                  </a>
                </div>
                {/* Quien ve una CLABE puede preferir arrancar hoy con tarjeta. */}
                <p className="mt-4">{t.configurator.transferAlt}</p>
                <div className="mt-3 grid gap-2">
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
            )}

            {/* Enviar la cotización por correo: pide el correo y confirma. */}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  setEmailOpen((v) => !v);
                  if (emailState !== "sent") setEmailState("idle");
                }}
                aria-expanded={emailOpen}
                aria-controls="quote-email-form"
                disabled={projectTotal <= 0}
                className="link"
              >
                <Mail aria-hidden className="h-5 w-5" />
                {t.configurator.emailQuote}
              </button>
              {emailOpen && (
                <form
                  id="quote-email-form"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendQuoteEmail();
                  }}
                  className="mt-2 flex flex-col gap-2"
                >
                  {emailState === "sent" ? (
                    <p role="status" className="flex items-start gap-2.5">
                      <Check aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-lime" />
                      {t.configurator.emailSent(emailSentTo)}
                    </p>
                  ) : (
                    <>
                      <label htmlFor="quote-email" className="font-semibold">
                        {t.configurator.emailLabel}
                      </label>
                      <input
                        id="quote-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={emailValue}
                        onChange={(e) => {
                          setEmailValue(e.target.value);
                          if (emailState === "invalid") setEmailState("idle");
                        }}
                        placeholder={t.configurator.emailPlaceholder}
                        aria-invalid={emailState === "invalid"}
                        aria-describedby={emailState === "invalid" || emailState === "failed" ? "quote-email-status" : undefined}
                        className="field"
                      />
                      {emailState === "invalid" && (
                        <p id="quote-email-status" role="alert" className="font-semibold text-destructive">
                          {t.configurator.emailInvalid}
                        </p>
                      )}
                      {emailState === "failed" && (
                        <div id="quote-email-status" role="alert">
                          <p className="font-semibold text-destructive">{t.configurator.emailFailed}</p>
                          <a href={quoteWhatsapp} target="_blank" rel="noopener noreferrer" className="link">
                            <FaWhatsapp aria-hidden className="h-5 w-5" />
                            {t.configurator.emailWhatsapp}
                          </a>
                        </div>
                      )}
                      <Button type="submit" size="sm" disabled={emailState === "sending"} className="self-start">
                        {emailState === "sending" ? (
                          <>
                            <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                            {t.configurator.emailSending}
                          </>
                        ) : (
                          t.configurator.emailSend
                        )}
                      </Button>
                    </>
                  )}
                </form>
              )}
            </div>

            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
              {t.configurator.securePaymentPrefix}{" "}
              <a href="/terminos" className="py-2 underline underline-offset-4 hover:text-lime">
                {t.configurator.terms}
              </a>{" "}
              {t.configurator.and}{" "}
              <a href="/privacidad" className="py-2 underline underline-offset-4 hover:text-lime">
                {t.configurator.privacyNotice}
              </a>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Teléfono y tableta: el total en vivo, pegado a la barra de abajo.
          Se quita cuando el resumen ya se ve. */}
      <button type="button" onClick={goToSummary} data-hidden={closedDock} className="total-dock on-electric">
        <span className="font-semibold">
          {mode === "anticipo" ? t.configurator.modeAdvanceLabel : t.configurator.modeFullLabel}
        </span>
        <span className="display-title text-[1.625rem]">{formatMoney(payableNow, currency)}</span>
        <span className="total-dock__go">
          <span className="sr-only">{t.configurator.viewSummary}</span>
          <ArrowDown aria-hidden className="h-5 w-5" strokeWidth={2.5} />
        </span>
      </button>
    </section>
  );
}
