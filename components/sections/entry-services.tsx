"use client";

import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";

import { useLanguage } from "@/lib/i18n/context";
import { openLuminaChat } from "@/lib/open-lumina";

/** Servicios de entrada como tarifario: qué es, qué incluye y cuánto cuesta. */
export function EntryServices() {
  const { t } = useLanguage();
  const e = t.entryServices;

  return (
    <section id="servicios-entrada" aria-labelledby="entry-title" className="band on-paper seam-l">
      <div className="wrap">
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-x-8">
          <h2 id="entry-title" className="display t-h2 lg:col-span-7">
            {e.title}
          </h2>
          <p className="t-lead max-w-[34rem] text-muted-foreground lg:col-span-5 lg:self-end">{e.subtitle}</p>
        </div>

        <ul className="mt-10 border-b border-border lg:mt-14">
          {e.items.map((item) => (
              <li key={item.id} className="rate">
                <div className="[grid-area:name]">
                  <h3 className="display-title t-h4 lg:text-[1.75rem]">{item.name}</h3>
                  <p className="mt-1.5 max-w-[30rem] text-muted-foreground">{item.desc}</p>
                  {item.id === "tarjetaDigital" && (
                    <Link href="/tarjeta" className="link mt-1">
                      {e.example}
                      <ArrowRight aria-hidden className="h-4 w-4" />
                    </Link>
                  )}
                </div>
                <ul className="feature-list [grid-area:list]">
                  {item.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <p className="display rate__price">{item.price}</p>
                <div className="rate__ask">
                  <button type="button" onClick={() => openLuminaChat(item.question)} className="link" aria-label={`${e.cta}: ${item.name}`}>
                    <MessageCircle aria-hidden className="h-4 w-4" />
                    {e.cta}
                  </button>
                </div>
              </li>
            ))}
        </ul>
        <p className="mt-6 max-w-[46rem] text-muted-foreground">{e.note}</p>
      </div>
    </section>
  );
}
