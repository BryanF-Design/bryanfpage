"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, X } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import type { Offer } from "./offer";
import { messages } from "./messages";
import styles from "./offer.module.css";

const plans = ["landing", "full", "update"];
type Quote = { plan: string; claimId: string; base: number; saving: number; total: number; contact: string };
type Props = {
  locale: Locale; original: string; offer: Offer; close: () => void;
  prepare: (offer: Offer, plan: string, signal: AbortSignal) => Promise<Quote>;
  valid: (view: Offer) => boolean;
};

export default function Request({locale, original, offer, prepare, valid, close}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const action = useRef<HTMLAnchorElement>(null);
  const task = useRef<AbortController | null>(null);
  const [plan, select] = useState(plans.includes(original) ? original : "landing");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [status, update] = useState<"idle" | "busy" | "error">("idle");
  const text = messages[locale];
  const early = offer.until < offer.end;
  const money = new Intl.NumberFormat(locale === "es" ? "es-MX" : locale, {style:"currency",currency:"MXN",currencyDisplay:"narrowSymbol",minimumFractionDigits:0,maximumFractionDigits:2});

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const opener = document.activeElement;
    node.showModal();
    return () => {
      task.current?.abort();
      if (node.open) node.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true});
    };
  }, []);
  useEffect(() => {
    if (!quote || !action.current) return;
    action.current.focus({preventScroll:true});
    action.current.scrollIntoView({block:"nearest", behavior:"instant"});
  }, [quote]);

  async function calculate() {
    if (!valid(offer) || !offer.active || status === "busy") return;
    task.current?.abort();
    const job = new AbortController();
    task.current = job;
    const timeout = window.setTimeout(() => job.abort(), 5000);
    update("busy");
    try {
      const amount = await prepare(offer, plan, job.signal);
      if (task.current !== job || !valid(offer) || job.signal.aborted) return;
      setQuote(amount);
      update("idle");
    } catch {
      if (task.current === job) update("error");
    } finally {
      window.clearTimeout(timeout);
    }
  }

  return createPortal(
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="january-title" aria-describedby="january-dates"
      onClose={event => { if (!event.currentTarget.open) close(); }}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }} data-clarity-mask="true">
      <div className={styles.page}>
        <header className={styles.top}>
          <h2 id="january-title">{text.heading} <em>2027</em></h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={text.close}><X size={22} aria-hidden /></button>
        </header>
        <p className={styles.benefit}><b>{offer.percent}<span>%</span></b><span>{text.intro}</span></p>
        <p className={styles.window} id="january-dates">{early ? text.early : text.until}</p>
        <p className={styles.names}>{text.plans.join(" · ")}</p>
        <label className={styles.field}>
          {text.select}
          <select value={plan} onChange={event => {
            const value = event.target.value;
            task.current?.abort(); task.current = null;
            select(value); setQuote(null); update("idle");
          }}>
            {plans.map((id,i) => <option key={id} value={id}>{text.plans[i]}</option>)}
          </select>
        </label>
        <div role="status" aria-live="polite" aria-atomic="true">
          {quote && <dl className={styles.lines}>
            {[quote.base,quote.saving,quote.total].map((value,i) => (
              <div key={text.amounts[i]}><dt>{text.amounts[i]}</dt><dd>{i===1?"−":""}{money.format(value/100)}</dd></div>
            ))}
          </dl>}
          {status === "error" && <p>{text.fail}</p>}
        </div>
        {quote && <p className={styles.reference} dir="ltr" data-clarity-mask="true">{quote.claimId}</p>}
        <p className={styles.how}>{text.contact}</p>
        {quote ? <a ref={action} className={styles.action} href={quote.contact} rel="noopener noreferrer nofollow" target="_blank"
          onClick={event => { if (!valid(offer)) { event.preventDefault(); close(); } }}>
          {text.action}<ArrowUpRight aria-hidden size={20} /></a> :
          <button className={styles.action} type="button" onClick={calculate} disabled={status==="busy"}>
            {status==="busy"?text.working:text.next}
          </button>}
        <p className={styles.noticeText}>{text.note}</p>
        <p className={styles.fine}>{text.excludes}</p>
      </div>
    </dialog>,
    document.body
  );
}
