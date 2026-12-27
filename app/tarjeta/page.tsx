import QRCode from "qrcode";

import { DigitalCard } from "@/components/digital-card";
import { CARD, QR_OPTIONS, buildQrVCard } from "@/lib/contact-card";
import { isWalletConfigured } from "@/lib/google-wallet";
import { createPageMetadata } from "@/lib/seo/page-metadata";

const TITLE = "Bryan F. · Tarjeta digital | BryanF Design";
const DESCRIPTION =
  "Tarjeta digital de Bryan F., diseñador y desarrollador web en la CDMX. Guarda el contacto, escríbele por WhatsApp o comparte la tarjeta con un QR.";

export const metadata = createPageMetadata({
  path: "/tarjeta",
  title: TITLE,
  description: DESCRIPTION,
  type: "profile",
  image: {
    url: `${CARD.website}/img/brand/bryan-tarjeta.jpg`,
    width: 1200,
    height: 630,
    alt: CARD.fullName + " · " + CARD.role,
  },
});

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${CARD.website}/conoceme#bryan`,
  name: CARD.fullName,
  jobTitle: CARD.role,
  image: `${CARD.website}${CARD.photo.src}`,
  url: `${CARD.website}/conoceme`,
  mainEntityOfPage: CARD.cardUrl,
  email: `mailto:${CARD.email}`,
  telephone: CARD.phone,
  worksFor: { "@id": `${CARD.website}/#organization` },
  address: {
    "@type": "PostalAddress",
    addressLocality: CARD.city,
    addressRegion: CARD.region,
    addressCountry: "MX",
  },
  sameAs: [CARD.social.linkedin],
};

export default async function TarjetaPage() {
  // Los QR se dibujan en el servidor como SVG: nítidos a cualquier tamaño y
  // sin JavaScript extra en el teléfono. Uno lleva el contacto completo (para
  // la cámara y Google Wallet) y otro solo el enlace a esta página.
  const color = { dark: "#101e19", light: "#ffffff" };
  const [qrContactSvg, qrLinkSvg] = await Promise.all([
    QRCode.toString(buildQrVCard(), { ...QR_OPTIONS, type: "svg", color }),
    QRCode.toString(CARD.cardUrl, { ...QR_OPTIONS, type: "svg", color }),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <DigitalCard
        qrContactSvg={qrContactSvg}
        qrLinkSvg={qrLinkSvg}
        walletEnabled={process.env.VERCEL_ENV !== "preview" && isWalletConfigured()}
      />
    </>
  );
}
