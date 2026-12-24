"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { QrCode } from "lucide-react";

import { trackEvent } from "@/lib/analytics";
import { CARD } from "@/lib/contact-card";
import { cn } from "@/lib/utils";

/** Grados por píxel arrastrado. */
const DRAG_RATIO = 0.55;
/** Por debajo de este movimiento el gesto cuenta como toque. */
const TAP_SLOP = 6;

/**
 * Tarjeta física: gira con el dedo o el ratón y al soltar asienta en la cara
 * más cercana; un toque la voltea. El arrastre es un extra: el botón de abajo
 * hace lo mismo con teclado y lector de pantalla. Frente: foto y nombre.
 * Reverso: el QR, que puede llevar el contacto completo (se guarda sin
 * internet y sirve para Google Wallet) o solo el enlace a esta página.
 * `touch-action: pan-y` deja el scroll vertical al navegador.
 */
export function FlipCard({ qrContactSvg, qrLinkSvg }: { qrContactSvg: string; qrLinkSvg: string }) {
  const [angle, setAngle] = useState(0);
  const [qrMode, setQrMode] = useState<"contacto" | "enlace">("contacto");
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; base: number; moved: boolean } | null>(null);

  const showingBack = Math.round(angle / 180) % 2 !== 0;

  function flip() {
    setAngle((a) => Math.round(a / 180) * 180 + 180);
    trackEvent("card_flip");
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, base: angle, moved: false };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < TAP_SLOP) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setAngle(d.base + dx * DRAG_RATIO);
  }

  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    setDragging(false);
    if (d.moved) setAngle((a) => Math.round(a / 180) * 180);
    else flip();
  }

  const face = "relative col-start-1 row-start-1 flex min-h-[31rem] flex-col overflow-hidden [backface-visibility:hidden]";

  return (
    <div>
      <div className="[perspective:1600px]">
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{ transform: `rotateY(${angle}deg)` }}
          className={cn(
            "grid cursor-grab touch-pan-y select-none [transform-style:preserve-3d] active:cursor-grabbing",
            !dragging && "transition-transform duration-700 [transition-timing-function:var(--ease-out)]"
          )}
        >
          {/* Frente */}
          <div aria-hidden={showingBack} className={cn(face, "on-electric")}>
            <div className="card-photo">
              <Image src={CARD.photo.src} alt={`Foto de ${CARD.fullName}`} fill priority sizes="(max-width: 640px) 100vw, 26rem" draggable={false} className="pointer-events-none object-cover object-[50%_20%]" />
            </div>
            <span aria-hidden className="card-seam" />
            <div className="card-text on-electric">
              <h1 id="card-name" className="display-hit text-[5rem]">
                {CARD.fullName}
              </h1>
              <p className="mt-2 font-semibold">{CARD.role}</p>
              <p className="text-muted-foreground">
                {CARD.company}, {CARD.city}
              </p>
            </div>
          </div>

          {/* Reverso */}
          <div aria-hidden={!showingBack} className={cn(face, "on-lime items-center justify-between p-6 [transform:rotateY(180deg)]")}>
            <Image src="/img/brand/logo-dark.png" alt="" width={720} height={253} className="pointer-events-none h-10 w-auto self-start" draggable={false} />
            <div className="relative my-5 w-full max-w-[18rem] bg-white p-5">
              <div
                role="img"
                aria-label={qrMode === "contacto" ? `Código QR con el contacto de ${CARD.fullName}` : `Código QR que abre ${CARD.cardUrl}`}
                className="aspect-square w-full [&_svg]:h-full [&_svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrMode === "contacto" ? qrContactSvg : qrLinkSvg }}
              />
              <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center bg-navy ring-[3px] ring-white">
                <Image src="/img/favicon.png" alt="" width={28} height={28} className="pointer-events-none h-6 w-6" draggable={false} />
              </span>
            </div>
            <div className="text-center">
              <p className="display-title t-h3">{qrMode === "contacto" ? "Escanéame y guárdame" : "Abre mi tarjeta"}</p>
              <p>{qrMode === "contacto" ? "Se agrega a tus contactos, sin internet" : CARD.cardUrl.replace(/^https?:\/\//, "")}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex min-h-12 flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={flip} aria-pressed={showingBack} className="btn btn-line">
          <QrCode aria-hidden className="h-5 w-5" />
          {showingBack ? "Ver el frente" : "Ver mi QR"}
        </button>
        {showingBack && (
          <div role="group" aria-label="Contenido del QR" className="flex">
            {(["contacto", "enlace"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={qrMode === mode}
                onClick={() => setQrMode(mode)}
                className={cn("min-h-11 px-3 font-semibold capitalize underline-offset-4", qrMode === mode && "underline decoration-lime decoration-[3px]")}
              >
                {mode}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
