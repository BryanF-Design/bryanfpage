"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Globe,
  Mail,
  MapPin,
  Phone,
  Share2,
  UserPlus,
  Wallet,
} from "lucide-react";
import { FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn, FaWhatsapp } from "react-icons/fa";

import { FlipCard } from "@/components/digital-card-flip";
import { SpanishPageLanguage } from "@/components/seo/spanish-page-language";
import { trackEvent } from "@/lib/analytics";
import { CARD } from "@/lib/contact-card";
import { cn } from "@/lib/utils";

const VCARD_URL = "/tarjeta/contacto.vcf";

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

  // La barra fija solo aparece cuando el botón grande de "Guardar contacto"
  // ya no está en pantalla, para no repetirlo dos veces a la vista.
  useEffect(() => {
    const el = saveRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setSaveInView(entry.isIntersecting));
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
        text: `${CARD.fullName}, ${CARD.role}. Guarda mi contacto:`,
        url: CARD.cardUrl,
      });
    } catch {
      // Cancelado por el usuario: no hay nada que hacer.
    }
  }

  return (
    <main id="main-content" tabIndex={-1} data-language="es-only" className="on-navy min-h-[100svh] pb-28 pt-6 outline-none sm:pb-16 lg:pt-12">
      <SpanishPageLanguage />

      <div className="mx-auto grid w-full max-w-[26rem] gap-8 px-4 lg:max-w-[64rem] lg:grid-cols-[26rem_minmax(0,1fr)] lg:gap-16 lg:px-8">
        <div className="lg:sticky lg:top-12 lg:self-start">
          <Link href="/" aria-label="BryanF Design: ir al inicio" className="mb-5 inline-flex min-h-11 items-center">
            <Image src="/img/brand/logo-light.png" alt="BryanF Design" width={720} height={253} priority sizes="140px" className="h-10 w-auto" />
          </Link>
          <FlipCard qrContactSvg={qrContactSvg} qrLinkSvg={qrLinkSvg} />
        </div>

        <div className="grid content-start gap-8 lg:pt-16">
          <div>
            <p className="t-lead">{CARD.bio}</p>
            <a
              ref={saveRef}
              href={VCARD_URL}
              download="Bryan-F-BryanF-Design.vcf"
              onClick={() => trackEvent("card_save_contact")}
              className="btn btn-lg btn-wide mt-6"
            >
              <UserPlus aria-hidden className="h-5 w-5" />
              Guardar contacto
            </a>
            <p className="mt-2 text-muted-foreground">Se agrega a tu agenda con foto.</p>
            {walletEnabled && (
              <a href="/tarjeta/google-wallet" rel="nofollow" onClick={() => trackEvent("card_google_wallet")} className="btn btn-line btn-wide mt-4">
                <Wallet aria-hidden className="h-5 w-5" />
                Agregar a Google Wallet
              </a>
            )}
            {walletError && (
              <p role="status" className="mt-4 border-l-4 border-lime pl-3">
                Google Wallet no respondió. Intenta de nuevo o usa <strong className="font-semibold">Guardar contacto</strong>.
              </p>
            )}
          </div>

          <section aria-label="Datos de contacto">
            <ul className="border-t border-border">
              {details.map(({ label, value, href, Icon }) => {
                const body = (
                  <>
                    <Icon aria-hidden className="h-5 w-5 shrink-0 text-lime" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] text-muted-foreground">{label}</span>
                      <span className="block break-words text-[1.0625rem] font-semibold">{value}</span>
                    </span>
                    {href && <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0" />}
                  </>
                );
                const row = "flex min-h-16 items-center gap-4 py-2.5";
                return (
                  <li key={label} className="border-b border-border">
                    {href ? (
                      <a href={href} {...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={row}>
                        {body}
                      </a>
                    ) : (
                      <div className={row}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
            <nav aria-label="Redes sociales" className="mt-3 flex gap-2">
              {social.map(({ label, href, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid h-12 w-12 place-items-center transition-colors hover:text-lime">
                  <Icon aria-hidden className="h-5 w-5" />
                </a>
              ))}
            </nav>
          </section>

          <section aria-labelledby="card-qr">
            <h2 id="card-qr" className="display-title t-h3">
              Comparte mi tarjeta
            </h2>
            <p className="mt-1.5 text-muted-foreground">Muestra el QR del reverso, mándala directo o guárdala en tu Wallet.</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              {canShare ? (
                <button type="button" onClick={share} className="btn btn-ice">
                  <Share2 aria-hidden className="h-5 w-5" />
                  Compartir
                </button>
              ) : (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${CARD.fullName}, ${CARD.role}. Guarda su contacto: ${CARD.cardUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("card_share_whatsapp")}
                  className="btn btn-ice"
                >
                  <FaWhatsapp aria-hidden className="h-5 w-5" />
                  Enviar por WhatsApp
                </a>
              )}
              <button type="button" onClick={copyLink} aria-live="polite" className="link">
                {copied ? <Check aria-hidden className="h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}
                {copied ? "Enlace copiado" : "Copiar enlace"}
              </button>
              {/* Google Wallet guarda cualquier QR desde una foto o captura. */}
              <a href="/tarjeta/qr-contacto.png" download="QR-contacto-Bryan-F.png" onClick={() => trackEvent("card_wallet_qr")} className="link">
                <Download aria-hidden className="h-4 w-4" />
                Descargar QR para Google Wallet
              </a>
            </div>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
              {walletEnabled && "¿Prefieres la foto? "}En Google Wallet toca <strong className="font-semibold text-ice">Agregar a Wallet</strong>, luego{" "}
              <strong className="font-semibold text-ice">Foto</strong>, y elige la imagen: el pase guarda el QR con mi nombre, teléfono, correo y sitio. Quien lo escanee me agrega a sus contactos al instante.
            </p>
          </section>

          <a href={CARD.reviewUrl} target="_blank" rel="noopener noreferrer" className="link w-fit">
            ¿Trabajamos juntos? Déjame una reseña en Google
            <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0" />
          </a>
          <p className="text-[0.9375rem] text-muted-foreground">
            © {new Date().getFullYear()} {CARD.company}. {CARD.tagline}
          </p>
        </div>
      </div>

      {/* Barra fija en teléfono: guardar el contacto siempre a un toque. */}
      <div
        aria-hidden={saveInView}
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 flex gap-2 bg-navy px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-1px_0_hsl(var(--border))] transition-transform duration-300 sm:hidden",
          saveInView && "pointer-events-none invisible translate-y-full"
        )}
      >
        <a
          tabIndex={saveInView ? -1 : 0}
          href={VCARD_URL}
          download="Bryan-F-BryanF-Design.vcf"
          onClick={() => trackEvent("card_save_contact", { position: "sticky" })}
          className="btn min-w-0 flex-1"
        >
          <UserPlus aria-hidden className="h-5 w-5" />
          Guardar contacto
        </a>
        <a href={CARD.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" tabIndex={saveInView ? -1 : 0} className="grid h-12 w-12 shrink-0 place-items-center text-lime">
          <FaWhatsapp aria-hidden className="h-6 w-6" />
        </a>
      </div>
    </main>
  );
}
