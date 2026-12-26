"use client";

import "./entry-services.css";
import { ArrowUpRight, Plus } from "lucide-react";
import { ENTRY_SERVICE_PRICES } from "@/lib/catalog";
import { formatMoney } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n/context";
import { studioCopy } from "@/lib/i18n/studio";
import { openLuminaChat } from "@/components/sections/lumina-feature";

export function EntryServices() {
  const { t, locale } = useLanguage();
  const services = t.entryServices;
  return (
    <section id="servicios-entrada" className="studio-small" aria-labelledby="small-title">
      <div data-fx="up">
        <span className="bf-over">{services.eyebrow} · MXN</span>
        <h2 id="small-title">{studioCopy[locale].more}</h2>
        <p>{services.subtitle}</p>
        <a href="/tarjeta" className="studio-card" aria-label={t.entryServices.items[0].name + " · BryanF Design"}>
          <img src="/img/brand/logo-light.png" width="720" height="253" alt="BryanF Design" loading="lazy" />
          <ArrowUpRight aria-hidden />
          <span>bryanfdesign.com</span>
        </a>
      </div>
      <div className="studio-catalog" data-fx="up">
        {services.items.map((item) => {
          const price = ENTRY_SERVICE_PRICES.find(({ id }) => item.id === id);
          const amount = price ? formatMoney(price.price, "MXN") : item.price;
          return (
            <details key={item.id}>
              <summary>
                <span>{item.name}</span>
                <strong>{price?.from ? services.fromPrice(amount) : amount}</strong>
                <Plus aria-hidden size={20} />
              </summary>
              <p>{item.desc}</p>
              <ul>{item.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
              <button className="bf-text" onClick={() => openLuminaChat(item.question)}>
                {services.cta} <ArrowUpRight aria-hidden size={18} />
              </button>
            </details>
          );
        })}
      </div>
    </section>
  );
}
