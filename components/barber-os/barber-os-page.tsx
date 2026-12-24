import { ArrowUpRight, Check, QrCode, Scissors } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { TrackedWhatsAppLink } from "@/components/analytics/tracked-whatsapp-link";
import { PageIntro } from "@/components/pages/page-intro";
import { ClosingCta } from "@/components/sections/closing-cta";
import { SiteFooter } from "@/components/sections/site-footer";
import { SiteHeader } from "@/components/sections/site-header";
import { Steps } from "@/components/sections/steps";
import { AnswerList, RelatedLinks } from "@/components/seo/service-landing-page";
import { SpanishPageLanguage } from "@/components/seo/spanish-page-language";
import {
  ADMIN_MODULES,
  BARBER_OS_NAME,
  BARBER_OS_SERVICE,
  BARBER_OS_SLUG,
  BARBER_OS_TRIAL_URL,
  FAQS,
  FEATURES,
  FLOW,
  LIVE_CASE,
  LOYALTY,
  RELATED,
  TRIAL_DAYS,
  TRIAL_EXCLUDES,
  TRIAL_INCLUDES,
  barberOsJsonLd,
} from "@/lib/barber-os";
import { WHATSAPP_URL } from "@/lib/seo/service-pages";
import { cn } from "@/lib/utils";

const pesos = new Intl.NumberFormat("es-MX");

/* ——— Piezas del producto, dibujadas en código ————————————————————————— */

/** Sellos de lealtad; el último lleva el descuento. */
function Stamps({ filled, className }: { filled: number; className?: string }) {
  return (
    <span role="img" aria-label={`${filled} de ${LOYALTY.stamps} sellos`} className={cn("stamps", className)}>
      {Array.from({ length: LOYALTY.stamps }, (_, i) => (
        <span key={i} data-on={i < filled} className="stamp">
          <span>{i === LOYALTY.stamps - 1 && i >= filled ? `${LOYALTY.discount}%` : <Scissors aria-hidden strokeWidth={2.25} />}</span>
        </span>
      ))}
    </span>
  );
}

/** Teléfono reservando y, encima, la tarjeta de lealtad. Es ilustración. */
function ProductArt() {
  const slots = ["10:00", "10:45", "11:30", "12:15", "13:00", "16:30"];
  return (
    <div aria-hidden className="product">
      <div className="product__phone">
        <p className="flex items-center justify-between">
          <span className="display-title text-[1.375em]">Tu barbería</span>
          <span className="font-semibold text-electric-deep">Abierto</span>
        </p>
        <p className="mt-[1em] font-semibold">Elige barbero</p>
        <div className="mt-[0.5em] grid grid-cols-3 gap-[0.4em]">
          {["Alex", "Mario", "Juan C."].map((name, i) => (
            <span key={name} data-on={i === 1} className="product__pick">
              {name}
            </span>
          ))}
        </div>
        <p className="mt-[1em] font-semibold">Hoy</p>
        <div className="mt-[0.5em] grid grid-cols-3 gap-[0.4em]">
          {slots.map((s, i) => (
            <span key={s} data-on={i === 2} data-off={i === 4} className="product__pick">
              {s}
            </span>
          ))}
        </div>
        <p className="product__confirm">Confirmar cita</p>
      </div>
      <div className="product__card">
        <div className="flex items-start justify-between gap-[1em]">
          <p>
            Tarjeta de lealtad
            <span className="display-title block text-[1.5em]">Tu barbería</span>
          </p>
          <span className="bg-ice p-[0.3em] text-navy">
            <QrCode className="h-[2.4em] w-[2.4em]" strokeWidth={1.75} />
          </span>
        </div>
        <Stamps filled={3} className="mt-[1.1em]" />
      </div>
    </div>
  );
}

/* ——— Página ——————————————————————————————————————————————————————— */

/** /sistema-para-barberias: el producto Barber OS. Textos en `lib/barber-os`. */
export function BarberOsPage() {
  const trial = (label: string, className: string) => (
    <TrackedWhatsAppLink href={BARBER_OS_TRIAL_URL} service={BARBER_OS_SLUG} className={className}>
      <FaWhatsapp aria-hidden className="h-5 w-5" />
      {label}
    </TrackedWhatsAppLink>
  );
  const live = (
    <a href={LIVE_CASE.url} target="_blank" rel="noopener noreferrer" className="link">
      Ver CortMart en vivo
      <ArrowUpRight aria-hidden className="h-4 w-4" />
    </a>
  );

  return (
    <>
      {barberOsJsonLd().map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      ))}
      <SpanishPageLanguage />
      <SiteHeader spanishOnly />

      <main id="main-content" tabIndex={-1} data-language="es-only">
        <PageIntro
          id="barber-os"
          spanishOnly
          crumb={BARBER_OS_SERVICE}
          title={`${BARBER_OS_SERVICE}: reservas, lealtad y caja en un solo lugar`}
          lead={`Con ${BARBER_OS_NAME}, tus clientes reservan eligiendo barbero y horario, confirman su llegada con QR y juntan sellos en su tarjeta de Google Wallet. Tú ves agenda, caja, inventario y reportes desde un panel.`}
          visual={<ProductArt />}
        >
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            {trial(`Probar ${TRIAL_DAYS} días gratis`, "btn")}
            {live}
          </div>
        </PageIntro>

        <section id="cortmart" aria-labelledby="cortmart-title" className="band on-ice">
          <div className="wrap grid items-end gap-x-12 gap-y-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 id="cortmart-title" className="display t-h2 max-w-[13ch]">
                Así funciona en {LIVE_CASE.name}
              </h2>
              <p className="display-hit mt-8 text-[clamp(6rem,17vw,15rem)] text-electric">${pesos.format(LIVE_CASE.revenue)}</p>
              <p className="mt-7 font-semibold">Ingresos registrados en el sistema, en MXN. {LIVE_CASE.cutoff}.</p>
            </div>
            <div className="lg:col-span-6">
              <dl className="border-t border-border">
                {LIVE_CASE.stats.map((stat) => (
                  <div key={stat.label} className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] items-center gap-4 border-b border-border py-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
                    <dt>
                      <span className="block font-semibold">{stat.label}</span>
                      <span className="text-muted-foreground">{stat.caption}</span>
                    </dt>
                    <dd className="display-hit order-first text-[clamp(3.25rem,6vw,5rem)]">
                      {stat.value}
                      {stat.suffix}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-muted-foreground">
                Cifras reales del panel de administración de {LIVE_CASE.name}. Sin proyecciones ni datos de ejemplo.
              </p>
            </div>
          </div>
        </section>

        <section id="funciones" aria-labelledby="funciones-title" className="band on-paper">
          <div className="wrap">
            <h2 id="funciones-title" className="display t-h2 max-w-[17ch]">
              Todo lo que tu barbería necesita para operar
            </h2>
            <p className="t-lead mt-4 max-w-[40rem] text-muted-foreground">
              Reservas, lealtad, cobros y reportes conectados entre sí: cada visita que confirmas actualiza todo lo demás, sin capturar dos veces.
            </p>
            <ul className="mt-10 border-t border-border">
              {FEATURES.map((feature) => (
                <li key={feature.title} className="grid gap-x-12 gap-y-1 border-b border-border py-5 lg:grid-cols-12 lg:items-baseline">
                  <h3 className="display-title t-h3 lg:col-span-5">{feature.title}</h3>
                  <p className="max-w-[42rem] text-[1.0625rem] lg:col-span-7">{feature.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="lealtad" aria-labelledby="lealtad-title" className="band on-electric seam-r">
          <div className="wrap">
            <div className="grid gap-x-12 gap-y-5 lg:grid-cols-12 lg:items-end">
              <h2 id="lealtad-title" className="display t-h2 max-w-[14ch] lg:col-span-6">
                Clientes que regresan, sin tarjetas de cartón
              </h2>
              <p className="t-lead lg:col-span-6">
                Cada cliente tiene su tarjeta con número y QR, en su cuenta y en Google Wallet. Cada visita confirmada pone un sello sola; el mostrador también puede sellar visitas sin cita.
              </p>
            </div>
            <Stamps filled={LOYALTY.stamps - 1} className="stamps--xl mt-10 lg:mt-14" />
            <p className="mt-5 max-w-[44rem] font-semibold">
              Un sello por visita. {LOYALTY.stamps} sellos dan {LOYALTY.discount}% de descuento: es la regla de CortMart y se ajusta a tu negocio.
            </p>
          </div>
        </section>

        <section id="flujo" aria-labelledby="flujo-title" className="band on-ice">
          <div className="wrap">
            <h2 id="flujo-title" className="display t-h2">
              De la reserva al sello
            </h2>
            <div className="mt-10 lg:mt-12">
              <Steps label="Recorrido de una visita" items={FLOW.map((s) => ({ title: s.title, body: `${s.who}: ${s.text}` }))} />
            </div>
          </div>
        </section>

        <section id="panel" aria-labelledby="panel-title" className="band on-navy">
          <div className="wrap grid gap-x-12 gap-y-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 id="panel-title" className="display t-h2 max-w-[11ch]">
                Tu negocio completo, en una pantalla
              </h2>
              <p className="t-lead mt-5 max-w-[32rem] text-muted-foreground">
                Agenda del día, cobros en efectivo o tarjeta, existencias de productos y reportes por barbero. El escáner de QR vive en el mismo panel, listo en el celular del mostrador.
              </p>
            </div>
            <ul className="border-t border-border sm:columns-2 sm:gap-x-10 lg:col-span-7">
              {ADMIN_MODULES.map((mod) => (
                <li key={mod} className="break-inside-avoid border-b border-border py-4">
                  <span className="display-title t-h4">{mod}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="prueba" aria-labelledby="prueba-title" className="band on-lime overflow-x-clip">
          <div className="wrap grid gap-x-12 gap-y-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 id="prueba-title">
                <span className="display-hit block text-[clamp(7rem,25vw,20rem)]">{TRIAL_DAYS} días</span>{" "}
                <span className="display t-h3 mt-3 block">para probarlo con tus clientes, gratis</span>
              </h2>
              <p className="t-lead mt-4 max-w-[32rem]">
                Dejamos tu sistema listo con tu información y lo usas en tu barbería durante {TRIAL_DAYS} días. Al terminar decides si sigues.
              </p>
              {trial("Empezar mi prueba", "btn btn-navy btn-lg mt-7")}
            </div>
            <div className="lg:col-span-6 lg:self-end">
              <h3 className="display-title t-h3">Incluido en la prueba</h3>
              <ul className="mt-3 border-t border-navy/30">
                {TRIAL_INCLUDES.map((item) => (
                  <li key={item} className="flex gap-3 border-b border-navy/30 py-3.5 text-[1.0625rem]">
                    <Check aria-hidden className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2.5} />
                    {item}
                  </li>
                ))}
              </ul>
              <h3 className="display-title t-h4 mt-8">No incluido: se cotiza aparte</h3>
              {TRIAL_EXCLUDES.map((item) => (
                <p key={item} className="mt-2 text-[1.0625rem]">
                  {item}
                </p>
              ))}
            </div>
          </div>
        </section>

        <section id="preguntas" aria-labelledby="preguntas-title" className="band on-ice">
          <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="preguntas-title" className="display t-h2 max-w-[11ch]">
                Lo que preguntan las barberías
              </h2>
              <p className="t-lead mt-4 text-muted-foreground">¿Tienes otra duda? Escríbeme y te muestro el sistema.</p>
              <TrackedWhatsAppLink href={WHATSAPP_URL} service={BARBER_OS_SLUG} className="link mt-3">
                <FaWhatsapp aria-hidden className="h-[1.125rem] w-[1.125rem]" />
                Preguntar por WhatsApp
              </TrackedWhatsAppLink>
            </div>
            <AnswerList items={FAQS} />
          </div>
        </section>

        <RelatedLinks title="¿Necesitas algo más a la medida?" links={RELATED} />

        <ClosingCta
          spanishOnly
          title="Tu barbería, con reservas y lealtad esta semana"
          lead={`Mándame tu logo, servicios, barberos y horarios. Yo lo configuro y empiezas tus ${TRIAL_DAYS} días de prueba gratis.`}
        >
          {trial("Quiero mi prueba gratis", "btn btn-navy btn-lg")}
          {live}
        </ClosingCta>
      </main>

      <SiteFooter spanishOnly />
    </>
  );
}
