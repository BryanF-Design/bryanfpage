"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { useLanguage } from "@/lib/i18n/context";
import { openLuminaChat } from "@/lib/open-lumina";
import { WHATSAPP_URL } from "@/lib/site-nav";

/** Las dos formas de resolver una duda, una a cada lado del corte. */
export function Duel() {
  const { t } = useLanguage();
  const d = t.duo;

  return (
    <section id="conoce" aria-labelledby="duel-title" className="duel on-paper">
      <div aria-hidden className="duel__plane" />
      <div className="wrap duel__grid">
        <h2 id="duel-title" className="display t-h2 duel__title">
          {d.title}
        </h2>

        <div className="duel__bryan">
          <h3 className="display-title t-h3">Bryan</h3>
          <p className="font-semibold">{d.bryanHours}</p>
          <p className="t-lead mt-3">{d.bryanBody}</p>
          <div className="mt-6 flex flex-col items-start gap-2">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn btn-navy">
              <FaWhatsapp aria-hidden className="h-5 w-5 shrink-0" />
              {d.bryanCta}
            </a>
            <Link href="/conoceme" className="link">
              {d.bryanMore}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <Image
          src="/img/brand/bryan-cutout.webp"
          alt=""
          width={1122}
          height={1114}
          sizes="(max-width: 1023px) 88vw, 40vw"
          className="duel__fig duel__fig--bryan"
        />

        <div className="duel__lumina on-electric">
          <h3 className="display-title t-h3">Lumina</h3>
          <p className="font-semibold">{d.luminaHours}</p>
          <p className="t-lead mt-3">{d.luminaBody}</p>
          <div className="mt-6 flex flex-col items-start gap-2">
            <button type="button" onClick={() => openLuminaChat()} className="btn btn-navy">
              {d.luminaCta}
            </button>
            <Link href="/lumina" className="link">
              {d.luminaMore}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <Image
          src="/img/lumina/v2/cutout/normal.webp"
          alt=""
          width={1058}
          height={1100}
          sizes="(max-width: 1023px) 88vw, 34vw"
          className="duel__fig duel__fig--lumina"
        />
      </div>
    </section>
  );
}
