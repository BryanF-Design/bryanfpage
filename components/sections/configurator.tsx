"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  Landmark,
  LayoutTemplate,
  PanelsTopLeft,
  Pencil,
  RefreshCcw,
  ReceiptText,
  Wrench,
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
import { StoryArrow } from "@/components/ui/story-arrow";
import { studioCopy } from "@/lib/i18n/studio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { JanuaryQuote } from "@/components/january/offer";
import { useLanguage } from "@/lib/i18n/context";
import { trackEvent } from "@/lib/analytics";
import { onConfirmedAction } from "@/lib/meta-pixel";
import { BETH_QUOTE_EVENT, quoteHref, type BethQuote } from "@/lib/beth-actions";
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

// Mostrar el método SPEI. La cuenta solo se consulta al solicitar las instrucciones.
type PayProvider = "stripe" | "mercadopago" | "transfer";

// Arte de Stripe Press y la versión blanca de Mercado Pago del kit del estudio.
// SPEI es el sistema de transferencia. No asumir qué banco usa el cliente.
const PAY_LOGOS = {
  stripe: { src: "/img/pagos/stripe.svg", alt: "Stripe", width: 360, height: 150 },
  mercadopago: { src: "/img/pagos/mercadopago-blanco.png", alt: "Mercado Pago", width: 789, height: 200 },
};

interface PayOptionButtonProps {
  provider: PayProvider;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Texto solo para lector de pantalla (p. ej. "transferencia" junto a SPEI). */
  srHint?: string;
  size?: "sm" | "md";
  "aria-expanded"?: boolean;
  "aria-controls"?: string;
}

/** La acción, el nombre de la marca y la ayuda siguen presentes para lectores de pantalla. */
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
  const logo = provider === "transfer" ? null : PAY_LOGOS[provider];
  const { locale } = useLanguage();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...aria}
      aria-busy={loading || undefined}
      data-pay-option={provider}
      data-size={size}
      className={styles.payOption}
    >
      <span className={styles.payLabel}>
        {label}
        {size === "md" && locale === "es" && (
          <small aria-hidden>{provider === "transfer" ? "Desde tu banco · MXN" :
            provider === "stripe" ? "Crédito o débito" : "Saldo o tarjeta"}</small>
        )}
      </span>
      <span className={styles.payMark}>
        {logo ? (
          <Image {...logo} alt={label === logo.alt ? "" : logo.alt} unoptimized />
        ) : (
          <><Landmark aria-hidden size={19} strokeWidth={1.75} /> SPEI</>
        )}
      </span>
      {srHint && srHint.toLowerCase() !== label.toLowerCase() && <span className="sr-only"> ({srHint})</span>}
      <span className={styles.payArrow} aria-hidden>
        {loading ? <Loader2 className="animate-spin" size={18} /> :
          provider === "transfer" ? <ChevronDown size={19} /> : <ArrowUpRight size={19} />}
      </span>
    </button>
  );
}

const WA_PHONE = "525663012505";
const USD_MXN_RATE = getUsdMxnRate(process.env.NEXT_PUBLIC_USD_MXN_RATE);

type BankDetails = Record<keyof Dictionary["configurator"]["bank"], string>;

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

const planIcons = { landing: LayoutTemplate, full: PanelsTopLeft, update: RefreshCcw, maintenance: Wrench };
const OFFER_EVENT = "studio:offer";

// Un enlace normal permite abrir la oferta en otra pestaña. Al seguirla en
// Inicio se actualizan los controles existentes sin perder el resto de la página.
export function selectOffer(event: MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const destination = document.getElementById("configurador");
  if (!destination) return;
  event.preventDefault();
  const href = event.currentTarget.href;
  if (location.href !== href) window.history.pushState(null, "", href);
  window.dispatchEvent(new Event(OFFER_EVENT));
  destination.focus({ preventScroll: true });
  destination.scrollIntoView({ behavior: isReducedMotionRequested() ? "instant" : "smooth" });
}

export function Configurator({ home = false, nextLabel }: { home?: boolean; nextLabel?: string }) {
  const { t, locale } = useLanguage();
  const PLANS = getPlans(t);
  const MODULES = getModules(t);


  const [planId, setPlanId] = useState<string>("full");
  const [mods, setMods] = useState<Record<string, boolean>>({});
  const [sections, setSections] = useState(0);
  const [mode, setMode] = useState<"liquidacion" | "anticipo">("liquidacion");
  const [currency, setCurrency] = useState<Currency>("MXN");
  const [hasBrief, setHasBrief] = useState(false);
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
  const [bank, setBank] = useState<BankDetails | null>(null);
  const [bankBusy, setBankBusy] = useState(false);

  async function toggleTransfer() {
    if (bankBusy) return;
    setTransfer(!transfer);
    if (transfer) { setBank(null); setCopied(""); return; }
    setBankBusy(true);
    try {
      const response = await fetch("/api/transfer", {
        method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selection: { planId, moduleIds: MODULES.filter((m) => mods[m.id]).map((m) => m.id), sections },
          modalidad: mode, currency: "MXN",
        }),
      });
      if (response.ok) setBank(await response.json());
    } catch {
      // Las instrucciones se pueden pedir por WhatsApp sin perder la cotización.
    } finally {
      setBankBusy(false);
    }
  }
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

  // Los controles flotantes dejan libre la barra del total en teléfono.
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

  // Un enlace con selección explícita tiene prioridad sobre la cotización
  // guardada. Las flechas del historial pueden reabrir otras ofertas sin recargar.
  useEffect(() => {
    function restoreSaved() {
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
    }

    function readOffer() {
      const params = new URLSearchParams(window.location.search);
      if (!params.has("plan") && !params.has("modules") && !params.has("sections")) return false;
      const requested = params.get("plan");
      setPlanId(requested && PLAN_META.some((p) => p.id === requested) ? requested : "full");
      const wanted = (params.get("modules") || "").split(",").map(s => s.trim());
      setMods(Object.fromEntries(MODULE_META.filter(m => wanted.includes(m.id)).map(m => [m.id, true])));
      const count = Number(params.get("sections"));
      setSections(Number.isFinite(count) ? Math.max(0, Math.min(MAX_SECTIONS, Math.floor(count))) : 0);
      setMode(params.get("mode") === "anticipo" ? "anticipo" : "liquidacion");
      setCurrency(params.get("currency") === "USD" ? "USD" : "MXN");
      return true;
    }

    // Mostrar solo un acceso al formulario. Las respuestas se recuperan en /gracias.
    function checkBrief(event?: Event) {
      if (event instanceof StorageEvent && event.key && !event.key.startsWith("bfd-brief-v1:")) return;
      try {
        const now = Date.now();
        setHasBrief(Object.keys(localStorage).some(key => {
          if (!key.startsWith("bfd-brief-v1:")) return false;
          try {
            const saved = JSON.parse(localStorage.getItem(key) || "null");
            return Number.isFinite(saved?.time) && now - saved.time < 7 * 86400000;
          } catch { return false; }
        }));
      } catch { /* Navegación privada. */ }
    }
    checkBrief();
    window.addEventListener("storage", checkBrief);
    window.addEventListener("pageshow", checkBrief);
    window.addEventListener(OFFER_EVENT, readOffer);
    window.addEventListener("popstate", readOffer);
    if (!readOffer()) restoreSaved();
    setRestored(true);
    return () => {
      window.removeEventListener("storage", checkBrief);
      window.removeEventListener("pageshow", checkBrief);
      window.removeEventListener(OFFER_EVENT, readOffer);
      window.removeEventListener("popstate", readOffer);
    };
  }, []);

  // Beth arma el cotizador en vivo: cuando recomienda un paquete desde el
  // chat, dispara `beth:quote` y aquí se aplica (ya validado por ella).
  useEffect(() => {
    function onBethQuote(event: Event) {
      const quote = (event as CustomEvent<BethQuote>).detail;
      if (!quote || !PLAN_META.some((p) => p.id === quote.plan)) return;
      setPlanId(quote.plan);
      setMods(
        Object.fromEntries(
          MODULE_META.filter((m) => quote.modules.includes(m.id)).map((m) => [m.id, true])
        )
      );
      setSections(Math.max(0, Math.min(MAX_SECTIONS, Math.floor(quote.sections || 0))));
      // Negociación: Beth puede dejarlo en 50 % de anticipo para arrancar hoy.
      setMode(quote.mode === "anticipo" ? "anticipo" : "liquidacion");
      setCurrency("MXN");
      trackEvent("beth_quote", { plan: quote.plan, modules: quote.modules.join(",") });
    }
    window.addEventListener(BETH_QUOTE_EVENT, onBethQuote);
    return () => window.removeEventListener(BETH_QUOTE_EVENT, onBethQuote);
  }, []);

  useEffect(() => {
    if (!restored) return;
    // Mantén recargables los enlaces de cotización editados. Una visita normal
    // guarda el borrador solo en este dispositivo y conserva la URL limpia.
    const url = new URL(window.location.href);
    const params = url.searchParams;
    if (params.has("plan") || params.has("modules") || params.has("sections")) {
      const write = (key: string, value: string) => value ? params.set(key, value) : params.delete(key);
      write("plan", planId);
      write("modules", MODULE_META.filter(m => mods[m.id]).map(m => m.id).join(","));
      write("sections", sections ? String(sections) : "");
      write("mode", mode === "anticipo" || params.has("mode") ? mode : "");
      write("currency", currency === "USD" || params.has("currency") ? currency : "");
      if (window.location.href !== url.href) window.history.replaceState(null, "", url.href);
    }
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
    if (process.env.NEXT_PUBLIC_BFD_PREVIEW === "1") {
      setStatus("Vista previa. Puedes revisar tu cotización sin realizar un cobro.");
      return;
    }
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
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setStatus(t.configurator.openFailed(String(data.error || res.status)));
        return;
      }
      const url = data.checkoutUrl || data.initPoint;
      if (url) {
        // Mercado Pago puede convertir una cotización en USD a MXN.
        const amount = Number(data.amount) || payableNow;
        const chargedCurrency = (data.currency as Currency) || currency;
        trackEvent("begin_checkout", {
          payment_provider: label,
          value: amount,
          currency: chargedCurrency,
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
          amount,
          currency: chargedCurrency,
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

  async function sendQuoteEmail(trusted: boolean) {
    if (emailState === "sending") return;
    if (process.env.NEXT_PUBLIC_BFD_PREVIEW === "1") {
      setStatus("Vista previa. La cotización no se envía por correo.");
      return;
    }
    const email = emailValue.trim();
    if (!EMAIL_RE.test(email)) {
      setEmailState("invalid");
      return;
    }
    const request = ++emailRequest.current;
    const confirmLead = trusted ? onConfirmedAction("Lead") : undefined;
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
        if (data.ok === true) confirmLead?.();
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
  // El brief lleva solo identificadores del catálogo. Nunca incluye datos bancarios ni precios.
  const transferBrief = new URLSearchParams({
    provider: "transfer", plan: planId, modules: moduleIds.join(","), sections: String(sections), mode,
  });
  const transferMsg = encodeURIComponent(
    bank ? t.configurator.whatsappTransferMsg({
      plan: plan.name,
      modules: moduleList,
      mode: mode === "anticipo" ? t.configurator.modeAdvanceLabel : t.configurator.modeFullLabel,
      total: formatMXN(projectTotalMxn),
      payNow: formatMXN(payableNowMxn),
    }) : [
      locale === "es" ? "Hola, Bryan. ¿Me compartes los datos para pagar por transferencia?" : t.configurator.transferRequest,
      plan.name, moduleList, paymentLabel, formatMXN(payableNowMxn) + " MXN", quoteKey,
    ].filter(Boolean).join("\n")
  );

  return (
    <section
      id="configurador"
      aria-labelledby="quote-title"
      tabIndex={-1}
      className={styles.configurator}
    >
      <div className={styles.heading}>
        <div>
          {home && <p className="bf-over"><span>03</span>{locale === "es" ? "Cotizador" : t.configurator.eyebrow}</p>}
          <h2 id="quote-title" className={styles.quoteTitle}>
            {locale === "es" ? <>Cotiza <em>tu web.</em></> : studioCopy[locale].quote}
          </h2>
        </div>
        <div className={styles.money}>
          <JanuaryQuote locale={locale} plan={planId} />
          <span>{t.configurator.currencyLabel}</span>
          <div role="group" aria-label={t.configurator.currencyLabel} className={cn(styles.segmented, styles.currency)}>
            {(["MXN", "USD"] as Currency[]).map((c) => (
              <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
      {currency === "USD" && <p className={styles.rate}>{t.configurator.currencyNote(String(USD_MXN_RATE))}</p>}

      <div className={styles.layout}>
        <div className={styles.steps}>
          <fieldset>
            <legend><StepHeader n={1} label={t.configurator.step1} /></legend>
            <div className={styles.plans}>
              {PLANS.map((p) => {
                const Icon = planIcons[p.id as keyof typeof planIcons];
                return (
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
                    <Icon aria-hidden size={24} strokeWidth={1.7} className={styles.planIcon} />
                    <span className={styles.planName}>{p.name}</span>
                    <span className={styles.price}>
                      {display(p.price)} <small>{currency}</small>
                    </span>
                  </label>
                );
              })}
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

          <fieldset>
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

          <fieldset id="pago" tabIndex={-1}>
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
            <div className={styles.help}>
              <button
                type="button"
                className={styles.askBeth}
                onClick={() => window.dispatchEvent(new CustomEvent("beth:open"))}
              >
                <Image src="/img/beth/v2/avatar/normal.webp" width={36} height={36} alt="" />
                {t.v2.beth.cta}
              </button>
            </div>
          </fieldset>
        </div>

        <div className="min-w-0">
          <div ref={summaryRef} id="cotizador-resumen" className={styles.summary}>
            <div className={styles.receipt}>
              <div className={styles.summaryHeading}>
                <p ref={summaryTitleRef} tabIndex={-1}>
                  <ReceiptText aria-hidden size={23} strokeWidth={1.8} />{t.configurator.summary}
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
                {mode === "anticipo" && (
                  <li className={styles.total}>
                    <span>{t.configurator.totalProject}</span>
                    <strong>{formatMoney(projectTotal, currency)}</strong>
                  </li>
                )}
              </ul>
              <div className={styles.payment} aria-live="polite" aria-atomic="true">
                <div className={styles.modeLine}>
                  <span>{mode === "anticipo" ? t.configurator.payNow : t.configurator.totalProject}</span>
                  <a href="#pago" aria-label={`${stepText(t.configurator.step3)} · ${paymentLabel}`}>
                    {paymentLabel} <Pencil aria-hidden size={14} />
                  </a>
                </div>
                <p key={`${payableNow}-${currency}`} className={styles.amount}>
                  {formatMoney(payableNow, currency)}
                </p>
                {currency === "USD" && (
                  <p className="text-sm text-ink/70">≈ {formatMXN(payableNowMxn)}</p>
                )}
                {mode === "anticipo" && (
                  <p className={styles.balance}>
                    {t.configurator.todayAdvance(formatMoney(payableNow, currency), formatMoney(remaining, currency))}
                  </p>
                )}
              </div>
            </div>

            <div className="relative flex min-w-0 flex-col gap-3">
              {hasBrief && (
                <a href="/gracias#briefing" data-no-marketing className={styles.resumeBrief}>
                  <Pencil aria-hidden size={16} /> {t.configurator.resumeBrief} <ArrowUpRight aria-hidden size={17} />
                </a>
              )}
              <div className="relative flex flex-col gap-2.5" role="group" aria-label={t.configurator.payNow}>
                <PayOptionButton
                  provider="stripe"
                  label={locale === "es" ? "Pagar con tarjeta" : t.configurator.payWith}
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
                  label={locale === "es" ? "Transferencia" : t.configurator.payWith}
                  onClick={toggleTransfer}
                  srHint={t.configurator.payAltTransfer}
                  aria-expanded={transfer}
                  aria-controls="bank-transfer-details"
                />
              </div>

              {status && (
                <p
                  className="relative flex items-start gap-2.5 rounded-inner bg-ink/[0.04] px-4 py-3 text-sm leading-snug text-ink/85"
                  role="status"
                >
                  <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-forest" />
                  {status}
                </p>
              )}

              {/* El pago abierto en otra pestaña: se puede verificar, reintentar
                  o descartar, y cambia solo cuando esa pestaña se cierra. */}
              {checkout && (
                <div
                  data-no-marketing
                  role="status"
                  aria-live="polite"
                  className="relative flex flex-col gap-3 rounded-inner bg-ink/[0.04] p-4 pr-12 text-sm leading-snug text-ink/85 ring-1 ring-inset ring-ink/10"
                >
                  <button
                    type="button"
                    onClick={() => setCheckout(null)}
                    aria-label={t.configurator.dismissNotice}
                    className="absolute right-1 top-1 grid size-11 place-items-center rounded-full text-ink/70 transition-colors hover:text-ink"
                  >
                    <X aria-hidden className="h-4 w-4" />
                  </button>
                  <p className="flex items-start gap-2.5">
                    {checkout.phase === "checking" ? (
                      <Loader2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-forest" />
                    ) : (
                      <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-forest" />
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
                    <Button
                      type="button"
                      size="sm"
                      className="self-start"
                      onClick={() => window.open(checkout.url, "_blank", "noopener,noreferrer")}
                    >
                      {t.configurator.openPayment}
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
                        className="border-ink/25 text-ink hover:border-ink/60"
                      >
                        {t.configurator.retryPayment}
                      </Button>
                      {checkout.phase === "error" && (
                        <Button asChild size="sm" variant="ghost" className="text-ink/85 hover:text-ink">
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
                  data-clarity-mask="true" aria-busy={bankBusy}
                  className="relative flex flex-col rounded-card bg-ink/[0.04] p-4 ring-1 ring-inset ring-ink/10 sm:p-5"
                >
                  <p className="mb-2 text-[0.9375rem] leading-snug text-ink/75 sm:text-sm">
                    {bankBusy ? t.configurator.opening(t.configurator.payAltTransfer) : bank
                      ? t.configurator.transferInstructions(formatMXN(payableNowMxn))
                      : t.configurator.transferRequest}
                  </p>
                  {bank && (Object.keys(bank) as (keyof BankDetails)[]).map((key) => ({
                    label: t.configurator.bank[key], value: bank[key],
                  })).map((b) => (
                    <div
                      key={b.label}
                      className="flex items-center gap-3 border-b border-ink/10 py-2 last:border-0"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-ink/70">{b.label}</span>
                        <span className="block break-words text-[0.9375rem] font-bold tabular-nums tracking-[0.01em] text-ink">
                          {b.value}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => copy(b.value, b.label)}
                        className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/10 text-ink transition-colors hover:bg-lime hover:text-ink"
                        aria-label={t.configurator.copyLabel(b.label)}
                      >
                        {copied === b.label ? (
                          <Check className="h-4 w-4 text-forest" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  ))}
                  <div className="mt-3 flex flex-col gap-2">
                    <Button asChild className="h-auto min-h-12 w-full whitespace-normal py-2 text-center leading-tight">
                      <a href={`/gracias?${transferBrief}#briefing`}>
                        <ReceiptText aria-hidden className="h-4 w-4" />
                        {t.configurator.transferBrief}
                      </a>
                    </Button>
                    <Button asChild variant="outline" className="h-auto min-h-12 w-full whitespace-normal py-2 text-center leading-tight">
                      <a
                        href={`https://wa.me/${WA_PHONE}?text=${transferMsg}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent("begin_checkout", {
                            payment_provider: "bank_transfer",
                            value: payableNowMxn,
                            currency: "MXN",
                          })
                        }
                      >
                        <FaWhatsapp className="h-4 w-4" />
                        {bank ? t.configurator.sendWhatsapp : "WhatsApp"}
                      </a>
                    </Button>
                    {bank && (<Button
                      asChild
                      variant="outline"
                      className="h-auto min-h-12 w-full whitespace-normal py-2 text-center leading-tight"
                    >
                      <a href="mailto:bryanf@bryanfdesign.com?subject=Comprobante%20de%20transferencia%20-%20BryanF%20Design">
                        {t.configurator.sendEmail}
                      </a>
                    </Button>)}
                  </div>
                  {/* Quien ve una CLABE puede preferir arrancar hoy con tarjeta. */}
                  <div className="mt-4 flex flex-col gap-2.5 border-t border-dashed border-ink/15 pt-4">
                    <p className="text-pretty text-sm leading-snug text-ink/80">{t.configurator.transferAlt}</p>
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
                className="h-auto min-h-12 w-full py-2 text-ink hover:bg-ink/[0.04] hover:text-ink"
              >
                <a
                  href={quoteWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track-service={`configurador_${plan.id}`}
                >
                  <FaWhatsapp aria-hidden className="h-4 w-4 text-forest" />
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
                  className="h-auto min-h-12 w-full py-2 text-ink/80 hover:bg-ink/[0.04] hover:text-ink"
                >
                  <Mail className="h-4 w-4" />
                  <span className="min-w-0 whitespace-normal text-center leading-tight">{t.configurator.emailQuote}</span>
                </Button>
                {emailOpen && (
                  <form
                    id="quote-email-form"
                    data-clarity-mask="true"
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendQuoteEmail(e.nativeEvent.isTrusted);
                    }}
                    className="flex flex-col gap-2 rounded-inner bg-ink/[0.04] p-3 ring-1 ring-inset ring-ink/10"
                  >
                    {emailState === "sent" ? (
                      <p role="status" className="flex items-start gap-2.5 px-1 py-1 text-sm leading-snug text-ink">
                        <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                        {t.configurator.emailSent(emailSentTo)}
                      </p>
                    ) : (
                      <>
                        <label htmlFor="quote-email" className="px-1 text-xs font-semibold text-ink/65">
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
                          <p id="quote-email-status" role="alert" className="px-1 text-sm text-ink/85">
                            {t.configurator.emailInvalid}
                          </p>
                        )}
                        {emailState === "failed" && (
                          <div id="quote-email-status" role="alert" className="flex flex-col gap-2 px-1 text-sm text-ink/85">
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

              <p className="relative px-2 text-center text-xs leading-relaxed text-ink/70">
                <ShieldCheck aria-hidden className="-mt-0.5 mr-1.5 inline h-4 w-4 text-forest" />
                {t.configurator.securePaymentPrefix}{" "}
                <a
                  href="/terminos"
                  className="rounded-sm py-3 underline underline-offset-2 transition-colors hover:text-forest"
                >
                  {t.configurator.terms}
                </a>{" "}
                {t.configurator.and}{" "}
                <a
                  href="/privacidad"
                  className="rounded-sm py-3 underline underline-offset-2 transition-colors hover:text-forest"
                >
                  {t.configurator.privacyNotice}
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </div>

      {nextLabel && (
        <div className={styles.next}>
          <a className="bf-step" href="#estudio">{nextLabel}<StoryArrow direction="down" progress={.75} /></a>
        </div>
      )}

      {/* Total móvil. Beth está en la cabecera, fuera de los controles de compra. */}
      <div
        className={cn(
          "fab-slot fixed bottom-[var(--fab-edge)] left-[calc(1.75rem+var(--fab-gap))] right-4 z-[118] motion-reduce:transition-none lg:hidden sm:left-auto sm:w-80 sm:right-6",
          showTotalDock
            ? "visible translate-y-0 opacity-100"
            : "pointer-events-none invisible translate-y-4 opacity-0"
        )}
      >
        <button
          type="button"
          onClick={goToSummary}
          className="flex h-[var(--fab-size)] w-full items-center gap-1.5 rounded-full bg-ink pl-4 pr-1.5 text-left text-white shadow-float ring-1 ring-white/10 transition-transform active:scale-[0.98]"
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
          <span className={styles.dockAction}>
            <span aria-hidden>{locale === "es" ? "Ver resumen" : t.configurator.summary}</span>
            <span className="sr-only">{t.configurator.viewSummary}</span>
          </span>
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
