"use client";

import "./entry-services.css";
import { ArrowUpRight, Check, MessageCircle, Plus } from "lucide-react";
import { ENTRY_SERVICE_PRICES } from "@/lib/catalog";
import { formatMoney } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n/context";
import { studioCopy } from "@/lib/i18n/studio";
import { openBethChat } from "@/components/sections/beth-feature";

export function EntryServices() {
  const { t, locale } = useLanguage();
  const services = t.entryServices;
  return (
    <section id="servicios-entrada" className="studio-small" aria-labelledby="small-title">
      <div className="studio-service-copy">
        <span className="bf-over">{services.eyebrow} · MXN</span>
        <h2 id="small-title">{studioCopy[locale].more}</h2>
        <p>{services.subtitle}</p>
      </div>
      <a href="/tarjeta" className="studio-sample" aria-label={services.items[0].name + " · BryanF Design · bryanfdesign.com"}>
        <span className="studio-card">
          <img src="/img/brand/logo-light.png" width="720" height="253" alt="BryanF Design" loading="lazy" />
          <span>bryanfdesign.com</span>
        </span>
        <span className="studio-sample-arrow"><ArrowUpRight aria-hidden size={24} /></span>
      </a>
      <div className="studio-catalog">
        {services.items.map((item, i) => {
          const price = ENTRY_SERVICE_PRICES.find(({ id }) => item.id === id);
          const amount = price ? formatMoney(price.price, "MXN") : item.price;
          return (
            <details key={item.id}>
              <summary>
                <small aria-hidden>{String(i + 1).padStart(2, "0")}</small>
                <span>{item.name}</span>
                <strong>{price?.from ? services.fromPrice(amount) : amount}</strong>
                <span className="studio-expand"><Plus aria-hidden size={21} /></span>
              </summary>
              <p>{item.desc}</p>
              <ul>{item.features.map((feature) => <li key={feature}><Check size={17} aria-hidden />{feature}</li>)}</ul>
              <button type="button" onClick={() => openBethChat(item.question)}>
                <MessageCircle aria-hidden size={18} />{services.cta}
              </button>
            </details>
          );
        })}
      </div>
    </section>
  );
}
