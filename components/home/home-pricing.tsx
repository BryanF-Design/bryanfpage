"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Check } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";

import { Button } from "@/components/ui/button";
import { HomeHeading } from "@/components/sections/section-heading";
import { TrackedWhatsAppLink } from "@/components/analytics/tracked-whatsapp-link";
import { useLanguage } from "@/lib/i18n/context";
import { BARBER_OS_PLAN, CONFIGURATOR_PLANS, ENTRY_SERVICE_PRICES, SERVICE_FROM } from "@/lib/catalog";
import { cardLoader } from "@/lib/image-loaders";
import { cn } from "@/lib/utils";

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const planPrice = (id: string) => CONFIGURATOR_PLANS.find((p) => p.id === id)!.price;
const ENTRY_FROM = Math.min(...ENTRY_SERVICE_PRICES.map((p) => p.price));

/**
 * Servicios y precios (id="precios"), en un solo lugar: los tres puntos de
 * partida se comparan de un vistazo y debajo, en filas, lo demás que Bryan
 * hace, con su precio y un enlace a su página. Los números salen de
 * lib/catalog.ts. La ilustración de cada paquete se recorta a su dibujo: el
 * nombre y el precio que trae impresos ya están en el texto.
 */
export function HomePricing() {
  const { t } = useLanguage();
  const p = t.v2.pricing;
  const h = t.v2.home;
  const plans = [
    { id: "landing", data: p.plans.landing, amount: planPrice("landing"), art: "/img/paquetes/ilustracion-landing-2000.webp" },
    { id: "site", data: p.plans.site, amount: planPrice("full"), featured: true, art: "/img/paquetes/ilustracion-sitio-completo-3500.webp" },
    { id: "software", data: p.plans.software, amount: SERVICE_FROM.software, from: true, art: "/img/paquetes/ilustracion-software-medida-10000.webp" },
  ];
  const others = [
    { name: t.configurator.plans.update.name, line: t.configurator.plans.update.desc, price: planPrice("update"), href: "/crear-web?plan=update" },
    { name: t.configurator.plans.maintenance.name, line: t.configurator.plans.maintenance.desc, price: planPrice("maintenance"), monthly: true, href: "/crear-web?plan=maintenance" },
    { name: h.uxName, line: h.uxLine, price: SERVICE_FROM.uxUi, from: true, href: "/diseno-ux-ui-mexico" },
    { name: "Barber OS", line: h.barberLine, price: BARBER_OS_PLAN.monthly, monthly: true, href: "/sistema-para-barberias" },
    { name: t.entryServices.eyebrow, line: t.entryServices.items.slice(0, 4).map((i) => i.name).join(", "), price: ENTRY_FROM, from: true, href: "#servicios-entrada" },
  ];

  return (
    <section id="precios" aria-labelledby="precios-title">
      <HomeHeading id="precios-title" title={h.servicesTitle}>
        <ul className="slash-list slash-list--text mt-5">
          {p.micro.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </HomeHeading>

      <div className="grid gap-5 md:grid-cols-3 lg:gap-6">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className={cn(
              "panel flex flex-col overflow-hidden",
              plan.featured ? "panel-ink" : "ring-1 ring-inset ring-ink/20"
            )}
          >
            <div className="relative aspect-[16/9] overflow-hidden rounded-t-[inherit] bg-mint ">
              <Image
                src={plan.art}
                alt=""
                fill
                loader={cardLoader}
                sizes="(min-width: 768px) 32vw, 92vw"
                className="origin-bottom scale-[1.22] object-cover object-bottom"
              />
            </div>
            <div className="flex flex-1 flex-col p-5 sm:p-6 lg:p-8">
              <h3 className="display-title text-[1.75rem] lg:text-[2.125rem]">{plan.data.name}</h3>
              <p className="mt-1 min-h-[1.5em] text-base font-semibold">
                {plan.featured && <span className="text-lime">{p.recommended}</span>}
              </p>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
                {plan.from && <span className="text-lg">{p.from}</span>}
                <span className="figure text-[clamp(2.75rem,4.3vw,4rem)]">{money(plan.amount)}</span>
                <span className="text-lg">MXN</span>
              </p>
              <ul className="mb-8 mt-6 flex flex-col gap-3 text-[1.0625rem] leading-snug">
                {plan.data.bullets.map((b) => (
                  <li key={b} className="flex gap-3">
                    <Check aria-hidden strokeWidth={3} className={cn("mt-[0.2em] h-[1.1em] w-[1.1em] shrink-0", plan.featured ? "text-lime" : "text-forest")} />
                    {b}
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" variant={plan.featured ? "default" : "outline"} className="mt-auto w-full whitespace-normal px-4 text-center">
                <TrackedWhatsAppLink
                  href={`https://wa.me/525663012505?text=${encodeURIComponent(plan.data.msg)}`}
                  service={`precios_${plan.id}`}
                >
                  <FaWhatsapp aria-hidden className="h-5 w-5" />
                  {plan.data.cta}
                </TrackedWhatsAppLink>
              </Button>
            </div>
          </article>
        ))}
      </div>

      <h3 className="mt-14 text-xl font-bold lg:mt-16">{h.otherServices}</h3>
      <ul className="mt-4 border-t-2 border-ink">
        {others.map((o) => {
          const Arrow = o.href.startsWith("#") ? ArrowDown : ArrowRight;
          return (
            <li key={o.name} className="border-b border-ink/20">
              <Link
                href={o.href}
                className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 py-5 transition-colors hover:bg-lime-soft md:grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)_auto_auto] md:gap-x-6 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_auto_auto] lg:gap-x-8 md:px-3"
              >
                <span className="text-xl font-bold leading-tight">{o.name}</span>
                <span className="col-start-1 row-start-2 text-[1.0625rem] leading-snug text-ink/80 md:col-start-2 md:row-start-1">{o.line}</span>
                <span className="col-start-1 row-start-3 flex items-baseline gap-1.5 whitespace-nowrap md:col-start-3 md:row-start-1 md:justify-self-end">
                  {o.from && <span className="text-base">{p.from}</span>}
                  <span className="figure text-[1.625rem]">{money(o.price)}</span>
                  <span className="text-base">MXN{o.monthly ? ` ${h.perMonth}` : ""}</span>
                </span>
                <Arrow aria-hidden className="col-start-2 row-span-3 row-start-1 h-6 w-6 md:col-start-4 md:row-span-1" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
