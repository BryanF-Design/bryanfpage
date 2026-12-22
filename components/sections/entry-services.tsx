"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  MessageCircle,
  Package,
  Printer,
  Signature,
  SmartphoneNfc,
  type LucideIcon,
} from "lucide-react";

import { openLuminaChat } from "@/components/sections/lumina-feature";
import { HomeHeading } from "@/components/sections/section-heading";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/currency";
import { ENTRY_SERVICE_PRICES } from "@/lib/catalog";
import { useLanguage } from "@/lib/i18n/context";

/** Ícono de cada producto, por id del catálogo. */
const ICONS: Record<string, LucideIcon> = {
  tarjetaDigital: SmartphoneNfc,
  tarjetaImprimible: Printer,
  firmaCorreo: Signature,
  kitPresencia: Package,
};

const priceOf = (id: string) => ENTRY_SERVICE_PRICES.find((p) => p.id === id)?.price ?? 0;

/**
 * Servicios de entrada: lo que se puede pedir sin hacer un sitio. Cuatro
 * productos en columnas para compararlos (nombre, precio, qué incluye). La
 * landing no se repite aquí: ya está en los precios. Cada botón abre el chat
 * de Lumina con la pregunta escrita, por eso lleva el icono del chat.
 */
export function EntryServices({}: { chapter?: number } = {}) {
  const { t } = useLanguage();
  const e = t.entryServices;
  const items = e.items.filter((item) => item.id in ICONS);

  return (
    <section id="servicios-entrada" aria-labelledby="entrada-title">
      <HomeHeading id="entrada-title" title={e.title} className="[&_h2]:max-w-[22ch] [&_h2]:text-[clamp(2.1rem,4.4vw,3.75rem)]">
        <p className="mt-5 max-w-[44rem] text-pretty text-lg leading-snug text-ink/80">{e.subtitle}</p>
      </HomeHeading>

      <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => {
          const Icon = ICONS[item.id];
          return (
            <li key={item.id} className="flex flex-col border-t-2 border-ink pt-5">
              <Icon aria-hidden className="h-8 w-8" strokeWidth={1.75} />
              <h3 className="mt-4 text-balance text-xl font-bold leading-tight sm:min-h-[2.5em]">{item.name}</h3>
              <p className="mt-3 flex items-baseline gap-1.5">
                <span className="figure text-[2.25rem]">{formatMoney(priceOf(item.id), "MXN")}</span>
                <span className="text-base">MXN</span>
              </p>
              <p className="mt-4 text-pretty text-[1.0625rem] leading-snug text-ink/80 xl:min-h-[5.6em]">{item.desc}</p>
              <ul className="mb-6 mt-4 flex flex-col gap-2 text-[1.0625rem] leading-snug">
                {item.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check aria-hidden strokeWidth={3} className="mt-[0.2em] h-[1.05em] w-[1.05em] shrink-0 text-forest" />
                    {f}
                  </li>
                ))}
              </ul>
              {item.id === "tarjetaDigital" && (
                <Link href="/tarjeta" className="text-link mb-3 inline-flex min-h-11 items-center gap-1.5 text-[1.0625rem] font-semibold">
                  {t.v2.home.cardExample}
                  <ArrowRight aria-hidden className="h-[1.125rem] w-[1.125rem]" />
                </Link>
              )}
              <Button
                variant="outline"
                onClick={() => openLuminaChat(item.question)}
                className="mt-auto h-auto min-h-12 w-full whitespace-normal px-4 py-2.5 text-center text-base leading-tight"
              >
                <MessageCircle aria-hidden className="h-[1.125rem] w-[1.125rem]" />
                <span>
                  {e.cta}
                  <span className="sr-only">: {item.name}</span>
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="mt-10 max-w-[52rem] text-pretty text-[1.0625rem] leading-snug text-ink/80">
        {e.note}{" "}
        <a href="#precios" className="text-link font-semibold text-ink">
          {t.v2.home.landingPointer}
        </a>
      </p>
    </section>
  );
}
