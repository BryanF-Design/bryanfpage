"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  Mail,
  MapPin,
  Phone,
  Share2,
  Star,
  UserPlus,
  Wallet,
} from "lucide-react";
import { FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn, FaWhatsapp } from "react-icons/fa";

import { FlipCard } from "@/components/digital-card-flip";
import { SpanishPageLanguage } from "@/components/seo/spanish-page-language";
import { trackEvent } from "@/lib/analytics";
import { CARD } from "@/lib/contact-card";
import styles from "./digital-card.module.css";

const VCARD_URL = "/tarjeta/contacto.vcf";

const quickActions = [
  { label: "Llamar", href: `tel:${CARD.phone}`, Icon: Phone, external: false },
  { label: "WhatsApp", href: CARD.whatsapp, Icon: FaWhatsapp, external: true },
  { label: "Correo", href: `mailto:${CARD.email}`, Icon: Mail, external: false },
  { label: "Sitio", href: CARD.website, Icon: Globe, external: true },
];

const details = [
  { label: "Teléfono", value: CARD.phoneLabel, href: `tel:${CARD.phone}`, Icon: Phone },
  { label: "WhatsApp", value: CARD.phoneLabel, href: CARD.whatsapp, Icon: FaWhatsapp },
  {
    label: "Correo",
    // <wbr>: en pantallas angostas el correo corta en la arroba.
    value: (
      <>
        bryanf@
        <wbr />
        bryanfdesign.com
      </>
    ),
    href: `mailto:${CARD.email}`,
    Icon: Mail,
  },
  { label: "Sitio web", value: CARD.websiteLabel, href: CARD.website, Icon: Globe },
  { label: "Ubicación", value: `${CARD.city}, ${CARD.country}`, href: null, Icon: MapPin },
] satisfies {
  label: string;
  value: ReactNode;
  href: string | null;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}[];

const social = [
  { label: "Instagram", href: CARD.social.instagram, Icon: FaInstagram },
  { label: "LinkedIn", href: CARD.social.linkedin, Icon: FaLinkedinIn },
  { label: "Facebook", href: CARD.social.facebook, Icon: FaFacebookF },
  { label: "GitHub", href: CARD.social.github, Icon: FaGithub },
];

function isExternal(href: string) {
  return href.startsWith("http");
}

/**
 * Tarjeta de presentación digital (/tarjeta). No aparece en la navegación: se
 * comparte con el QR o el enlace. Pensada primero para teléfono: una columna,
 * botones grandes al alcance del pulgar y "Guardar contacto" siempre visible
 * abajo.
 */
export function DigitalCard({
  qrContactSvg,
  qrLinkSvg,
  walletEnabled,
}: {
  qrContactSvg: string;
  qrLinkSvg: string;
  /** Hay credenciales de Google Wallet: se muestra "Agregar a Google Wallet". */
  walletEnabled: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [saveInView, setSaveInView] = useState(true);
  const [walletError, setWalletError] = useState(false);
  const copyTimer = useRef<number>();
  const saveRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    // /tarjeta/google-wallet regresa aquí con ?wallet=error si no pudo crear el pase.
    setWalletError(new URLSearchParams(window.location.search).get("wallet") === "error");
    return () => window.clearTimeout(copyTimer.current);
  }, []);

  // La barra fija aparece al dejar atrás el botón de guardar. Mantiene
  // libres los accesos rápidos en los teléfonos de menor altura.
  useEffect(() => {
    const el = saveRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setSaveInView(entry.boundingClientRect.bottom > 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(CARD.cardUrl);
    } catch {
      // Navegadores sin portapapeles: se selecciona a mano del prompt.
      window.prompt("Copia el enlace de la tarjeta:", CARD.cardUrl);
    }
    setCopied(true);
    trackEvent("card_copy_link");
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
  }

  async function share() {
    trackEvent("card_share");
    try {
      await navigator.share({
        title: `${CARD.fullName} · ${CARD.company}`,
        text: `${CARD.fullName}, ${CARD.role}. Guarda mi contacto en tu agenda.`,
        url: CARD.cardUrl,
      });
    } catch {
      // Cancelado por el usuario: no hay nada que hacer.
    }
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      data-language="es-only"
      className={styles.page}
    >
      <SpanishPageLanguage />
      <header className={styles.header}>
        <Link href="/" aria-label="BryanF Design, inicio">
          <Image src="/img/brand/logo-light.png" alt="" width={720} height={253} priority />
        </Link>
        <Link href="/" className={styles.back}>
          <ArrowLeft aria-hidden size={16} />
          Inicio
        </Link>
      </header>

      <div className={styles.layout}>
        <div className={styles.identity}>
          <FlipCard qrContactSvg={qrContactSvg} qrLinkSvg={qrLinkSvg} />
          <nav aria-label="Accesos rápidos" className={styles.quick} data-fx="stagger">
            {quickActions.map(({ label, href, Icon, external }) => (
              <a
                key={label}
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group flex flex-col items-center gap-1.5 py-2 text-xs font-semibold text-ink"
              >
                <span className="grid size-11 place-items-center rounded-full bg-ink text-lime transition-transform group-hover:-translate-y-1">
                  <Icon aria-hidden className="h-[1.1rem] w-[1.1rem]" />
                </span>
                {label}
              </a>
            ))}
          </nav>

          <a
            ref={saveRef}
            href={VCARD_URL}
            download="Bryan-F-BryanF-Design.vcf"
            onClick={() => trackEvent("card_save_contact")}
            className="group flex min-h-16 items-center justify-between gap-2 rounded-full bg-lime py-2 pl-6 pr-2 text-ink transition-transform active:scale-[0.98]"
          >
            <span className="flex flex-col leading-tight">
              <span className="text-base font-bold">Guardar contacto</span>
              <span className="text-xs font-medium text-ink/70">Se agrega a tu agenda con foto</span>
            </span>
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-lime transition-transform group-hover:rotate-[-8deg]">
              <UserPlus aria-hidden className="h-5 w-5" />
            </span>
          </a>

          {walletEnabled && (
            <a
              href="/tarjeta/google-wallet"
              rel="nofollow"
              onClick={() => trackEvent("card_google_wallet")}
              className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-black text-[0.9375rem] font-semibold text-white shadow-[0_14px_30px_-16px_rgb(0_0_0/0.8)] transition-transform active:scale-[0.98]"
            >
              <Wallet aria-hidden className="h-5 w-5" />
              Agregar a Google Wallet
            </a>
          )}
          {walletError && (
            <p role="status" className="rounded-2xl bg-white px-4 py-3 text-center text-sm text-ink/75">
              Google Wallet no respondió. Intenta de nuevo o usa{" "}
              <strong className="font-semibold text-ink">Guardar contacto</strong>.
            </p>
          )}

        </div>
        <div className={styles.contact}>
          <p className={styles.eyebrow}>Tarjeta digital</p>
          <h2>Hablemos.</h2>
          <p className={styles.intro}>{CARD.bio}</p>
          <section aria-label="Datos de contacto">
            <ul className={styles.details}>
              {details.map(({ label, value, href, Icon }) => {
                const body = (
                  <>
                    <span className="grid size-9 shrink-0 place-items-center text-ink">
                      <Icon aria-hidden className="h-[1.1rem] w-[1.1rem]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink/65">
                        {label}
                      </span>
                      <span className="block break-words text-base font-semibold text-ink sm:text-lg">
                        {value}
                      </span>
                    </span>
                    {href && (
                      <ArrowUpRight
                        aria-hidden
                        className="h-4 w-4 shrink-0 text-ink/35 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
                      />
                    )}
                  </>
                );
                return (
                  <li key={label}>
                    {href ? (
                      <a
                        href={href}
                        {...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="group flex items-center gap-3 py-3 transition-colors hover:bg-ink/[.03]"
                      >
                        {body}
                      </a>
                    ) : (
                      <div className="flex items-center gap-3 py-3">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* ── Redes ──────────────────────────────────────────────── */}
          <nav aria-label="Redes sociales" className="my-6 flex gap-3">
            {social.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="grid size-12 place-items-center rounded-full border border-ink/25 text-ink transition-colors hover:bg-ink hover:text-lime"
              >
                <Icon aria-hidden className="h-5 w-5" />
              </a>
            ))}
          </nav>

          {/* ── Compartir ──────────────────────────────────────────── */}
          <section aria-labelledby="card-qr" className={styles.share}>
            <h2 id="card-qr">Comparte mi tarjeta</h2>
            <p>Gira la tarjeta para mostrar el código QR o comparte el enlace.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {canShare ? (
                <button
                  type="button"
                  onClick={share}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white transition-transform active:scale-[0.97]"
                >
                  <Share2 aria-hidden className="h-4 w-4 text-lime" />
                  Compartir
                </button>
              ) : (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `${CARD.fullName}, ${CARD.role}. Guarda su contacto: ${CARD.cardUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("card_share_whatsapp")}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white transition-transform active:scale-[0.97]"
                >
                  <FaWhatsapp aria-hidden className="h-4 w-4 text-lime" />
                  Enviar
                </a>
              )}
              <button
                type="button"
                onClick={copyLink}
                aria-live="polite"
                className="flex h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-ink/15 text-sm font-semibold text-ink transition-[transform,border-color] hover:border-ink/50 active:scale-[0.97]"
              >
                {copied ? (
                  <>
                    <Check aria-hidden className="h-4 w-4 text-lime-deep" />
                    ¡Copiado!
                  </>
                ) : (
                  <>
                    <Copy aria-hidden className="h-4 w-4" />
                    Copiar enlace
                  </>
                )}
              </button>
            </div>

            {/* Google Wallet guarda cualquier QR desde una foto o captura. */}
            <a
              href="/tarjeta/qr-contacto.png"
              download="QR-contacto-Bryan-F.png"
              onClick={() => trackEvent("card_wallet_qr")}
              className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-full border border-ink/20 px-3 py-2 text-center text-sm font-semibold text-ink transition-transform active:scale-[0.97]"
            >
              <Wallet aria-hidden className="h-4 w-4 text-forest" />
              Descargar QR para Google Wallet
            </a>
            <p className="mt-3 text-sm leading-relaxed text-ink/75">
              En Google Wallet elige <strong>Agregar a Wallet → Foto</strong> y selecciona la imagen que descargaste.
            </p>
          </section>

          <a
            href={CARD.reviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex items-center justify-center gap-2 py-3 text-center text-sm font-semibold text-ink/80 underline underline-offset-4 hover:text-ink"
          >
            <Star aria-hidden className="h-4 w-4 fill-lime text-lime-deep" />
            ¿Trabajamos juntos? Déjame una reseña en Google
          </a>
          <p className="mt-2 text-center text-xs text-ink/65">
            © {new Date().getFullYear()} {CARD.company} · {CARD.tagline}
          </p>
        </div>
      </div>

      {/* Barra fija en teléfono: guardar el contacto siempre a un toque. */}
      {/* El margen izquierdo deja libre la pestaña de accesibilidad. */}
      <div
        aria-hidden={saveInView}
        className={`fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-canvas via-canvas/95 to-transparent pb-[max(1rem,env(safe-area-inset-bottom))] pl-12 pr-4 pt-6 transition-[transform,opacity] duration-300 sm:hidden ${
          saveInView ? "pointer-events-none translate-y-full opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <div className="mx-auto flex max-w-[26rem] gap-2">
          <a
            tabIndex={saveInView ? -1 : 0}
            href={VCARD_URL}
            download="Bryan-F-BryanF-Design.vcf"
            onClick={() => trackEvent("card_save_contact", { position: "sticky" })}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-ink text-[0.9375rem] font-semibold text-white shadow-[0_14px_30px_-14px_hsl(var(--ink)/0.8)] active:scale-[0.98]"
          >
            <UserPlus aria-hidden className="h-5 w-5 text-lime" />
            Guardar contacto
          </a>
          <a
            href={CARD.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            tabIndex={saveInView ? -1 : 0}
            className="grid h-14 w-14 place-items-center rounded-full bg-lime text-ink shadow-[0_14px_30px_-14px_hsl(var(--lime-deep)/0.9)] active:scale-[0.98]"
          >
            <FaWhatsapp aria-hidden className="h-6 w-6" />
          </a>
        </div>
      </div>
    </main>
  );
}
