import {
  ArrowUpRight,
  BellRing,
  CalendarCheck,
  Check,
  CreditCard,
  LayoutDashboard,
  Minus,
  Palette,
  QrCode,
  Scissors,
  Stamp,
  Users,
  type LucideIcon,
} from "lucide-react";

import { StatCounter } from "@/components/ui/stat-counter";
import { MarqueeBand } from "@/components/sections/marquee-band";
import { Chapter, Closing, Cover, ProjectSpread, Questions, Quote, Related, ServiceEdition, number } from "@/components/seo/service-edition";
import { cn } from "@/lib/utils";
import {
  ADMIN_MODULES,
  BARBER_OS_NAME,
  BARBER_OS_SERVICE,
  BARBER_OS_SLUG,
  BARBER_OS_CTA,
  BARBER_OS_TRIAL_URL,
  GUARANTEE_DAYS,
  MONTHLY_PRICE_LABEL,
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
  type FeatureIcon,
} from "@/lib/barber-os";
import { WHATSAPP_URL } from "@/lib/seo/service-pages";
import "./barber-os.css";

const FEATURE_ICONS: Record<FeatureIcon, LucideIcon> = {
  calendar: CalendarCheck,
  stamp: Stamp,
  qr: QrCode,
  dashboard: LayoutDashboard,
  card: CreditCard,
  app: BellRing,
  team: Users,
  brand: Palette,
};

/** Teléfono con el flujo de reserva: barbero, horario y confirmar. */
function BookingPhone({ className }: { className?: string }) {
  const barbers = [
    { initials: "AL", name: "Alex" },
    { initials: "MR", name: "Mario" },
    { initials: "JC", name: "Juan C." },
  ];
  const slots = ["10:00", "10:45", "11:30", "12:15", "13:00", "16:30"];
  return (
    <div className={cn("rounded-[2.1rem] bg-ink p-2 shadow-float", className)}>
      <div className="overflow-hidden rounded-[1.6rem] bg-white">
        <div className="flex items-center justify-between bg-forest px-4 pb-3 pt-4 text-white">
          <span className="text-[0.7rem] font-semibold text-white/70">Reservar cita</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 text-[0.65rem] font-bold text-ink">
            <span aria-hidden className="size-1.5 rounded-full bg-ink" />
            Abierto
          </span>
        </div>
        <div className="flex flex-col gap-3.5 p-4">
          <div>
            <p className="text-[0.7rem] font-semibold text-ink/55">Servicio</p>
            <div className="mt-1.5 flex items-center justify-between rounded-inner bg-mint px-3 py-2.5">
              <span className="text-sm font-bold text-ink">Corte + barba</span>
              <span className="text-xs font-semibold text-ink/60">45 min</span>
            </div>
          </div>
          <div>
            <p className="text-[0.7rem] font-semibold text-ink/55">Elige barbero</p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {barbers.map((b, i) => (
                <span
                  key={b.initials}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-inner px-1 py-2",
                    i === 1 ? "bg-ink text-white" : "bg-mint text-ink"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-full text-[0.65rem] font-bold",
                      i === 1 ? "bg-lime text-ink" : "bg-white text-ink"
                    )}
                  >
                    {b.initials}
                  </span>
                  <span className="text-[0.65rem] font-semibold">{b.name}</span>
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[0.7rem] font-semibold text-ink/55">Horario · hoy</p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {slots.map((s, i) => (
                <span
                  key={s}
                  className={cn(
                    "rounded-full py-1.5 text-center text-[0.7rem] font-bold tabular-nums",
                    i === 2
                      ? "bg-lime text-ink"
                      : i === 4
                        ? "bg-ink/[0.04] text-ink/30 line-through"
                        : "bg-mint text-ink"
                  )}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
          <span className="mt-0.5 flex items-center justify-between rounded-full bg-ink py-1.5 pl-4 pr-1.5 text-xs font-semibold text-white">
            Confirmar cita
            <span className="grid size-7 place-items-center rounded-full bg-lime text-ink">
              <Check aria-hidden className="size-3.5" strokeWidth={3} />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

function TrialButton() {
  return <Quote href={BARBER_OS_TRIAL_URL} service={BARBER_OS_SLUG}>{BARBER_OS_CTA}</Quote>;
}

function LiveLink() {
  return <a className="ed-link" href={LIVE_CASE.url} target="_blank" rel="noopener noreferrer">
    Ver CortMart en vivo <ArrowUpRight size={18} aria-hidden />
  </a>;
}

function LoyaltyPass() {
  return (
    <span className="barber-pass">
      <span><strong>Tarjeta de lealtad</strong><QrCode aria-hidden /></span>
      <span className="barber-stamps" aria-hidden>
        {Array.from({ length: LOYALTY.stamps }, (_, i) => (
          <span key={i} data-filled={i < 3}>{i === LOYALTY.stamps - 1 ? "%" : <Scissors />}</span>
        ))}
      </span>
      <span>LC-0000-0000 <strong>3 de {LOYALTY.stamps} sellos</strong></span>
    </span>
  );
}

export function BarberOsPage() {
  return (
    <ServiceEdition schema={barberOsJsonLd()}>
      <Cover
        id="barber-os"
        trail={BARBER_OS_NAME}
        note={BARBER_OS_SERVICE}
        title={["Sistema para", "barberías"]}
        scale={18}
        subhead="Reservas, lealtad y caja en un solo lugar"
        visual={
          <ProjectSpread desktop="/img/cv/shots/cortmart.webp" name={LIVE_CASE.name}
            detail="Participación en Partum Design" href={LIVE_CASE.url}><LoyaltyPass /></ProjectSpread>
        }
      >
        <div className="barber-price">
          <strong>{MONTHLY_PRICE_LABEL}</strong> con el setup incluido<br />
          <a href="#prueba">{TRIAL_DAYS} días de prueba gratis</a> · Garantía de {GUARANTEE_DAYS} días contra defectos
        </div>
        <p>Tus clientes reservan eligiendo barbero y horario, confirman su llegada con QR y juntan sellos en su tarjeta de Google Wallet. Tú ves agenda, caja, inventario y reportes desde un panel. Ya funciona en vivo en {LIVE_CASE.name}.</p>
        <div className="ed-actions"><TrialButton /><LiveLink /></div>
      </Cover>

      <section id="cortmart" aria-labelledby="cortmart-title" className="ed-section ed-split">
        <div className="ed-stack">
          <Chapter id="cortmart" index={1} label="Caso en vivo · Partum Design">Así funciona en {LIVE_CASE.name}</Chapter>
          <div>Ingresos registrados en el sistema
            <StatCounter value={LIVE_CASE.revenue} prefix="$" className="barber-total" />
            <p className="ed-mono">MXN · {LIVE_CASE.cutoff}</p>
          </div>
          <a className="ed-link" href={LIVE_CASE.url} target="_blank" rel="noopener noreferrer">
            Visitar el sitio de CortMart <ArrowUpRight aria-hidden size={18} />
          </a>
        </div>
        <div>
          <ul className="barber-stats">
            {LIVE_CASE.stats.map((stat) => (
              <li key={stat.label}>
                <strong>{stat.label}</strong>
                <StatCounter value={stat.value} suffix={stat.suffix} className="barber-total" />
                <span>{stat.caption}</span>
              </li>
            ))}
          </ul>
          <p className="barber-source">Cifras reales del panel de administración de {LIVE_CASE.name}. Sin proyecciones ni datos de ejemplo.</p>
        </div>
      </section>

      <section id="funciones" className="ed-section ed-cases" aria-labelledby="funciones-title">
        <div className="ed-split">
          <Chapter id="funciones" index={2} label="Funciones">Todo lo que tu barbería necesita para operar</Chapter>
          <p>Reservas, lealtad, cobros y reportes están conectados. Cada visita que confirmas actualiza todo lo demás, sin capturar dos veces.</p>
        </div>
        <div className="barber-features">
          {FEATURES.map(({ title, text, icon }) => {
            const Icon = FEATURE_ICONS[icon];
            return (
              <article key={title}>
                <Icon size={26} aria-hidden /><div><h3>{title}</h3><p>{text}</p></div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="lealtad" className="ed-section ed-ink" aria-labelledby="lealtad-title">
        <div className="ed-split">
          <div className="ed-stack">
            <Chapter id="lealtad" index={3} label="Tarjeta de lealtad">Clientes que regresan, <em>sin tarjetas de cartón</em></Chapter>
            <p>Cada cliente tiene su tarjeta con número y QR, en su cuenta y en Google Wallet. Cada visita confirmada suma un sello automáticamente. El mostrador también puede sellar visitas sin cita.</p>
            <div className="barber-offer">
              <div aria-hidden>{Array.from({ length: LOYALTY.stamps }, (_, i) =>
                <span key={i}>{i === LOYALTY.stamps - 1 ? "%" : <Scissors />}</span>
              )}</div>
              <h3>{LOYALTY.discount}% de descuento</h3>
              <p>Un sello por visita. En CortMart, {LOYALTY.stamps} sellos dan {LOYALTY.discount}% de descuento. La regla se ajusta a tu negocio.</p>
            </div>
          </div>
          <div className="ed-stack">
            <h3>De la reserva al sello</h3>
            <ol className="ed-list ed-flow">
              {FLOW.map((step, i) => (
                <li key={step.title}>
                  <span>{number(i + 1)}</span>
                  <div><small>{step.who}</small><strong>{step.title}</strong><p>{step.text}</p></div>
                </li>
              ))}
            </ol>
            <details className="barber-demo">
              <summary>Ver ejemplo de reserva</summary>
              <BookingPhone className="mt-5 max-w-72 mx-auto" />
            </details>
          </div>
        </div>
        <MarqueeBand words={["Reservas", "Lealtad", "QR", "Caja", "Reportes", "Google Wallet"]} />
      </section>

      <section id="panel" className="ed-section ed-split" aria-labelledby="panel-title">
        <div className="ed-stack">
          <Chapter id="panel" index={4} label="Panel de administración">Tu negocio completo, en una pantalla</Chapter>
          <p>Agenda del día, cobros en efectivo o tarjeta, existencias de productos y reportes por barbero. El escáner de QR vive en el mismo panel, listo en el celular del mostrador.</p>
        </div>
        <ul className="barber-modules">
          {ADMIN_MODULES.map((mod, i) => <li key={mod}><span className="ed-mono">{number(i + 1)}</span>{mod}</li>)}
        </ul>
      </section>

      <section id="prueba" className="ed-section ed-split ed-cut" aria-labelledby="prueba-title">
        <div className="ed-stack">
          <Chapter index={5} id="prueba" label="Prueba gratis">{TRIAL_DAYS} días para probarlo con tus clientes, gratis</Chapter>
          <p>Dejamos tu sistema listo con tu información y lo usas en tu barbería durante {TRIAL_DAYS} días. Al terminar decides si sigues. La renta es de <strong>{MONTHLY_PRICE_LABEL}</strong>, con el setup incluido y garantía de {GUARANTEE_DAYS} días contra defectos.</p>
          <TrialButton />
        </div>
        <div className="ed-delivery">
          <h3>Incluido en la prueba · $0</h3>
          <ul className="ed-list">
            {TRIAL_INCLUDES.map(item => <li key={item}><Check aria-hidden size={20} />{item}</li>)}
          </ul>
          <h3>No incluido · se cotiza aparte</h3>
          <ul className="ed-list">
            {TRIAL_EXCLUDES.map(item => <li key={item}><Minus aria-hidden size={20} />{item}</li>)}
          </ul>
        </div>
      </section>

      <Questions items={FAQS} service={BARBER_OS_SLUG} href={WHATSAPP_URL} index={6}
        title="Lo que preguntan las barberías" intro="¿Tienes otra duda? Escríbenos y te mostramos el sistema." />
      <Related links={RELATED}>¿Necesitas algo más a la medida?</Related>
      <Closing title="Tu barbería, con reservas y lealtad esta semana">
        <p>Mándanos tu logo, servicios, barberos y horarios. Nosotros lo configuramos y empiezas tus {TRIAL_DAYS} días de prueba gratis. Después, {MONTHLY_PRICE_LABEL} con el setup incluido.</p>
        <div className="ed-actions"><TrialButton /><LiveLink /></div>
      </Closing>
    </ServiceEdition>
  );
}
