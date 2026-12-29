"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import styles from "./offer.module.css";

const Detail = dynamic(() => import("./request"), { ssr: false });
const endpoint = "/api/enero";
const openEvent = "bfd:january-quote";

export type Offer = { active: true; now: number; until: number; end: number; percent: number };
type Price = Offer & { plan: string; claimId: string; base: number; saving: number; total: number; contact: string };
let state: Offer | null = null;
let current: AbortController | undefined;
let deadline = 0;
let timeout = 0;
const subscriptions = new Set<() => void>();
const snapshot = () => state;
const empty = () => null;
const labels: Record<Locale, [string, string, string]> = {
  es: ["en tu web", "1–7 enero", "Ver condiciones"],
  en: ["off your site", "Jan 1–7", "See terms"],
  pt: ["no seu site", "1–7 jan", "Ver condições"],
  de: ["Rabatt", "1.–7. Jan.", "Bedingungen"],
  fr: ["sur votre site", "1–7 janv.", "Conditions"],
  ja: ["割引", "1月1日〜7日", "条件を確認"],
  zh: ["优惠", "1月1日–7日", "查看条款"],
};

const shortAction: Record<Locale, string> = {
  es: "Oferta", en: "Offer", pt: "Oferta", de: "Aktion", fr: "Offre", ja: "特典", zh: "优惠",
};

function period(offer: Offer, dates: string): string {
  return offer.active && offer.until < offer.end ? "00:00–00:59 CDMX" : dates;
}

function notify(next: Offer | null) {
  state = next;
  for (const callback of subscriptions) callback();
}

function cancel() {
  window.clearTimeout(timeout);
  current?.abort();
  current = undefined;
  deadline = 0;
}

function valid(value: Offer | null): value is Offer {
  return Boolean(value && value.active === true &&
    Number.isSafeInteger(value.now) && Number.isSafeInteger(value.until) && Number.isSafeInteger(value.end) &&
    value.now < value.until && value.until <= value.end && Number.isInteger(value.percent) &&
    value.percent > 0 && value.percent < 100);
}

// Una consulta para la portada y el cotizador. Sin hora local, contador personal ni almacenamiento.
async function refresh() {
  cancel();
  notify(null);
  if (document.hidden || !subscriptions.size) return;
  const controller = new AbortController();
  current = controller;
  const started = performance.now();
  const timer = window.setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(endpoint, { cache: "no-store", credentials: "omit", redirect: "error", signal: controller.signal });
    if (!res.ok) throw new Error();
    const data: Offer | {active: false; now: number; until: number} | null = await res.json();
    if (controller !== current || controller.signal.aborted || !data) return;
    if (!Number.isSafeInteger(data.now) || !Number.isSafeInteger(data.until) || data.until <= data.now) return;
    // Margen conservador ante respuestas tardías. Cada frontera exige una nueva lectura del servidor.
    deadline = started + data.until - data.now;
    const left = deadline - performance.now();
    if (data.active && valid(data) && left > 30) notify(data);
    timeout = window.setTimeout(refresh, Math.max(120, Math.min(86_400_000, left - 20)));
  } catch {
    // Un fallo de red deja disponibles la cotización y los precios ordinarios.
    if (controller === current && subscriptions.size && !document.hidden) timeout = window.setTimeout(refresh, 120_000);
  } finally {
    window.clearTimeout(timer);
  }
}

function suspend() { cancel(); notify(null); }
function onVisible() { if (document.hidden) suspend(); else void refresh(); }
function restore(event: PageTransitionEvent) {
  if (event.persisted && !current && !document.hidden) void refresh();
}
function subscribe(callback: () => void) {
  subscriptions.add(callback);
  if (subscriptions.size === 1) {
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", suspend);
    window.addEventListener("pageshow", restore);
    window.addEventListener("online", onVisible);
    window.addEventListener("offline", suspend);
    void refresh();
  }
  return () => {
    subscriptions.delete(callback);
    if (!subscriptions.size) {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", suspend);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("online", onVisible);
      window.removeEventListener("offline", suspend);
      suspend();
    }
  };
}

export function stillValid(view: Offer) {
  return view === state && !document.hidden && performance.now() < deadline;
}

async function prepare(offer: Offer, plan: string, signal: AbortSignal): Promise<Price> {
  if (!offer.active || !stillValid(offer)) throw new Error();
  const res = await fetch(endpoint, {
    method: "POST", cache: "no-store", credentials: "omit", redirect: "error",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }), signal,
  });
  if (res.status === 410) void refresh();
  if (!res.ok || signal.aborted) throw new Error();
  const quote: Price = await res.json();
  if (!valid(quote) || !quote.active || quote.plan !== plan || !stillValid(offer) ||
      !/^BF27-[A-F0-9]{20}$/.test(quote.claimId) || !quote.contact?.includes(quote.claimId) ||
      quote.percent !== offer.percent || quote.until !== offer.until || quote.end !== offer.end ||
      ![quote.base, quote.saving, quote.total].every(n => Number.isSafeInteger(n) && n > 0) ||
      quote.base !== quote.total + quote.saving || !/^https:\/\/wa\.me\/\d+\?text=/.test(quote.contact)) {
    if (!signal.aborted) void refresh();
    throw new Error();
  }
  return quote;
}

export function JanuaryLink({ locale }: { locale: Locale }) {
  const offer = useSyncExternalStore(subscribe, snapshot, empty);
  if (!offer) return null;
  const [benefit, dates, action] = labels[locale];
  return (
    <button type="button" className={styles.inline} aria-haspopup="dialog" data-january-link
      aria-label={offer.percent + "% " + benefit + " · " + shortAction[locale] + " · " + action + " · " + period(offer, dates)}
      onClick={() => window.dispatchEvent(new Event(openEvent))}>
      <b>{offer.percent}%</b>
      <span className={styles.subject}>{benefit}</span>
      <span className={styles.compact}>{shortAction[locale]}</span>
      <ArrowUpRight aria-hidden size={14} />
    </button>
  );
}

export function JanuaryQuote({ locale, plan }: { locale: Locale; plan: string }) {
  const offer = useSyncExternalStore(subscribe, snapshot, empty);
  const [dialog, open] = useState<Offer | null>(null);
  useEffect(() => {
    const launch = () => { if (offer && stillValid(offer)) open(offer); };
    window.addEventListener(openEvent, launch);
    return () => window.removeEventListener(openEvent, launch);
  }, [offer]);
  if (!offer) return null;
  const [benefit, dates, action] = labels[locale];
  return (
    <>
      {["landing", "full", "update"].includes(plan) && <button type="button" className={styles.notice} aria-haspopup="dialog" data-january-quote
        title={offer.percent + "% " + benefit + " · " + action}
        onClick={() => { if (stillValid(offer)) open(offer); }}>
        <b>{offer.percent}%</b>
        <span className={styles.short}>{shortAction[locale]}</span>
        <span className={styles.long}>{action}</span>
        <span className={styles.info}>{period(offer, dates)}</span>
        <ArrowUpRight size={16} aria-hidden />
      </button>}
      {dialog === offer && <Detail locale={locale} original={plan} offer={offer} prepare={prepare}
        valid={stillValid} close={() => open(null)} />}
    </>
  );
}
