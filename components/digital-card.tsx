"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight, Check, Copy, Download, Globe, Mail, MapPin, Phone, Share2, Star, UserPlus, Wallet,
} from "lucide-react";
import { FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn, FaWhatsapp } from "react-icons/fa";

import { FlipCard } from "@/components/digital-card-flip";
import { SpanishPageLanguage } from "@/components/seo/spanish-page-language";
import { trackEvent } from "@/lib/analytics";
import { CARD } from "@/lib/contact-card";
import styles from "./digital-card.module.css";

const vCard = "/tarjeta/contacto.vcf";
const fileName = "Bryan-F-BryanF-Design.vcf";
const contact = [
  { label: "WhatsApp", value: "Escríbeme", href: CARD.whatsapp, Icon: FaWhatsapp },
  { label: "Llamar", value: CARD.phoneLabel, href: "tel:" + CARD.phone, Icon: Phone },
  { label: "Correo", value: CARD.email, href: "mailto:" + CARD.email, Icon: Mail },
  { label: "Sitio web", value: CARD.websiteLabel, href: CARD.website, Icon: Globe },
];
const social = [
  { label: "Instagram", href: CARD.social.instagram, Icon: FaInstagram },
  { label: "LinkedIn", href: CARD.social.linkedin, Icon: FaLinkedinIn },
  { label: "Facebook", href: CARD.social.facebook, Icon: FaFacebookF },
  { label: "GitHub", href: CARD.social.github, Icon: FaGithub },
];
const shareLink = "https://wa.me/?text=" + encodeURIComponent(`${CARD.fullName} · ${CARD.role}\n${CARD.cardUrl}`);

export function DigitalCard({ qrContactSvg, qrLinkSvg, walletEnabled }: {
  qrContactSvg: string;
  qrLinkSvg: string;
  walletEnabled: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [saveInView, setSaveInView] = useState(true);
  const [walletError, setWalletError] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);
  const saveRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    setWalletError(new URLSearchParams(window.location.search).get("wallet") === "error");
    const el = saveRef.current;
    const observer = el && "IntersectionObserver" in window
      ? new IntersectionObserver(([e]) => setSaveInView(e.boundingClientRect.bottom > 0))
      : null;
    if (el) observer?.observe(el);
    return () => {
      observer?.disconnect();
      window.clearTimeout(copyTimer.current);
    };
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(CARD.cardUrl);
    } catch {
      window.prompt("Copia el enlace de la tarjeta", CARD.cardUrl);
      return;
    }
    setCopied(true);
    trackEvent("card_copy_link");
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
  }

  async function share() {
    try {
      await navigator.share({
        title: `${CARD.fullName} · ${CARD.company}`,
        text: `${CARD.fullName}, ${CARD.role}. Guarda mi contacto en tu agenda.`,
        url: CARD.cardUrl,
      });
      trackEvent("card_share");
    } catch (err) {
      if (!(err instanceof Error && err.name === "AbortError")) setCanShare(false);
    }
  }

  return (
    <main id="main-content" tabIndex={-1} data-language="es-only" className={styles.page}>
      <SpanishPageLanguage />
      <header className={styles.header}>
        <Link href="/" aria-label="BryanF Design, inicio">
          <img src="/img/brand/logo-light.png" alt="" width={720} height={253} />
        </Link>
        <div className={styles.sharing}>
          <button type="button" onClick={copyLink} aria-label={copied ? "Enlace copiado" : "Copiar enlace"} aria-live="polite">
            {copied ? <Check aria-hidden size={18} /> : <Copy aria-hidden size={17} />}
            <span>{copied ? "¡Copiado!" : "Copiar enlace"}</span>
          </button>
          {canShare
            ? <button type="button" onClick={share}><Share2 aria-hidden size={17} />Compartir</button>
            : <a href={shareLink} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("card_share_whatsapp")}>
              <Share2 aria-hidden size={17} />Compartir
            </a>}
        </div>
      </header>

      <div className={styles.layout}>
        <FlipCard qrContactSvg={qrContactSvg} qrLinkSvg={qrLinkSvg} />
        <div className={styles.connect}>
          <div className={styles.greeting}>
            <p><MapPin aria-hidden size={15} />{CARD.city}, {CARD.country}</p>
            <h2>Hagamos algo <em>juntos.</em></h2>
            <p>{CARD.bio}</p>
          </div>
          <a className={styles.save} ref={saveRef} href={vCard} download={fileName} onClick={() => trackEvent("card_save_contact")}>
            <UserPlus size={21} aria-hidden />Guardar contacto
          </a>
          <nav aria-label="Contacto directo" className={styles.actions}>
            {contact.map(({ label, value, href, Icon }) => (
              <a key={label} href={href} {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                <Icon aria-hidden /><span>{label}<small>{value}</small></span>
              </a>
            ))}
          </nav>
          {walletEnabled && <a href="/tarjeta/google-wallet" className={styles.wallet} rel="nofollow"
            onClick={() => trackEvent("card_google_wallet")}><Wallet aria-hidden size={18} />Agregar a Google Wallet</a>}
          {walletError && <p role="status">Google Wallet no respondió. Puedes guardar el contacto directamente en tu agenda.</p>}

          <address className={styles.mobileDetails}>
            <a href={"tel:" + CARD.phone}>{CARD.phoneLabel}</a>
            <a href={"mailto:" + CARD.email}>{CARD.email}</a>
          </address>
          <div className={styles.work}>
            <Link href="/casos">Ver proyectos <ArrowUpRight size={18} aria-hidden /></Link>
            <Link href="/crear-web#configurador">Cotizar mi web <ArrowUpRight size={18} aria-hidden /></Link>
          </div>
          <nav className={styles.social} aria-label="Redes sociales">
            {social.map(({ Icon, label, href }) => <a key={label} href={href} aria-label={label} target="_blank" rel="noopener noreferrer"><Icon aria-hidden /></a>)}
          </nav>
        </div>
      </div>
      <footer className={styles.footer}>
        <details>
          <summary><Download aria-hidden size={17} />Guardar QR en Google Wallet</summary>
          <div>
            <p>En Google Wallet, elige <strong>Agregar a Wallet → Foto</strong> y selecciona el QR que descargaste.</p>
            <a href="/tarjeta/qr-contacto.png" download="QR-contacto-Bryan-F.png" onClick={() => trackEvent("card_wallet_qr")}>
              Descargar QR de contacto <Download aria-hidden size={16} />
            </a>
          </div>
        </details>
        <a href={CARD.reviewUrl} target="_blank" rel="noopener noreferrer">
          <Star size={17} aria-hidden />Dejar una reseña en Google <ArrowUpRight aria-hidden size={15} />
        </a>
      </footer>
      <div aria-hidden={saveInView} className={styles.dock}>
        <a tabIndex={saveInView ? -1 : 0} href={vCard} download={fileName}
          onClick={() => trackEvent("card_save_contact", { position: "sticky" })}>
          <UserPlus size={19} aria-hidden />Guardar contacto
        </a>
        <a href={CARD.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" tabIndex={saveInView ? -1 : 0}>
          <FaWhatsapp aria-hidden />
        </a>
      </div>
    </main>
  );
}
