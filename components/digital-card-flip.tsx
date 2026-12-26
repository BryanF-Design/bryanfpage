"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { RotateCw } from "lucide-react";

import { trackEvent } from "@/lib/analytics";
import { CARD } from "@/lib/contact-card";
import styles from "./digital-card.module.css";

/** Grados por píxel arrastrado. */
const DRAG_RATIO = 0.55;
/** Por debajo de este movimiento el gesto cuenta como toque. */
const TAP_SLOP = 6;

/**
 * Tarjeta física en 3D. Flota y se mece todo el tiempo (animación CSS en el
 * envoltorio, ver `.dc-float` en globals.css) y encima gira con el dedo: al
 * arrastrar sigue al puntero y al soltar asienta en la cara más cercana; un
 * toque (o Enter/Espacio) la voltea. Frente: foto y nombre. Reverso: el QR,
 * que puede llevar el contacto completo (se guarda sin internet y sirve para
 * Google Wallet) o solo el enlace a esta página.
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

  function cancelDrag() {
    if (drag.current) setAngle(drag.current.base);
    drag.current = null;
    setDragging(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flip();
    }
  }

  return (
    <div className="flex flex-col items-center">
      <div className="w-full [perspective:1400px]">
        <div className="dc-float [transform-style:preserve-3d]" style={{ animation: showingBack ? "none" : undefined, animationPlayState: dragging ? "paused" : "running" }}>
          <div
            role="button"
            tabIndex={0}
            aria-label={showingBack ? "Voltear tarjeta: ver frente" : "Voltear tarjeta: ver código QR"}
            aria-pressed={showingBack}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={cancelDrag}
            onKeyDown={onKeyDown}
            style={{ transform: `rotateY(${angle}deg)` }}
            className={`relative grid cursor-grab touch-pan-y select-none rounded-[1.25rem] outline-none [transform-style:preserve-3d] focus-visible:ring-4 focus-visible:ring-lime/60 active:cursor-grabbing ${
              dragging ? "" : "transition-transform [transition-duration:900ms] [transition-timing-function:cubic-bezier(.2,.9,.25,1.15)]"
            }`}
          >
            {/* ── Frente ─────────────────────────────────────────── */}
            <div
              aria-hidden={showingBack}
              className={styles.front}
            >
              <div className={styles.availability}>
                <span>Disponible</span>
                <span>{CARD.city}</span>
              </div>
              <Image
                className={styles.orbit}
                src="/img/brand/orbita.webp"
                alt=""
                width={1000}
                height={800}
                sizes="440px"
                priority
                draggable={false}
              />
              <Image
                className={styles.portrait}
                src="/img/brand/bryan-hero.webp"
                alt=""
                width={704}
                height={1184}
                priority
                draggable={false}
                sizes="280px"
              />
              <div className={styles.name}>
                <h1 id="card-name">{CARD.fullName}</h1>
                <p>{CARD.role}</p>
                <em>{CARD.tagline}</em>
              </div>
            </div>

            {/* ── Reverso ────────────────────────────────────────── */}
            <div
              aria-hidden={!showingBack}
              className="relative col-start-1 row-start-1 flex flex-col items-center justify-between overflow-hidden rounded-[1.25rem] bg-lime px-5 pb-6 pt-5 text-ink shadow-[0_34px_60px_-30px_hsl(var(--lime-deep)/0.9)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
            >
              <div className="relative flex w-full flex-wrap items-center justify-between gap-2">
                <Image
                  src="/img/brand/logo-dark.png"
                  alt=""
                  width={720}
                  height={253}
                  className="pointer-events-none h-7 w-auto"
                  draggable={false}
                />
                {/* Selector de contenido: no debe voltear la tarjeta. */}
                <div
                  role="group"
                  aria-label="Contenido del QR"
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerUp={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="flex rounded-full bg-ink/10 p-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em]"
                >
                  {(["contacto", "enlace"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      tabIndex={showingBack ? 0 : -1}
                      aria-pressed={qrMode === mode}
                      onClick={() => setQrMode(mode)}
                      className={`rounded-full px-3 py-1.5 transition-colors ${
                        qrMode === mode ? "bg-ink text-lime" : "text-ink/70"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full max-w-[16rem] rounded-[1.75rem] bg-white p-5 shadow-[0_20px_40px_-24px_hsl(var(--ink)/0.6)]">
                <div
                  role="img"
                  aria-label={
                    qrMode === "contacto"
                      ? `Código QR con el contacto de ${CARD.fullName}`
                      : `Código QR que abre ${CARD.cardUrl}`
                  }
                  className="aspect-square w-full [&_svg]:h-full [&_svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: qrMode === "contacto" ? qrContactSvg : qrLinkSvg }}
                />
                <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-lg bg-ink ring-[3px] ring-white">
                  <Image
                    src="/img/favicon.png"
                    alt=""
                    width={28}
                    height={28}
                    className="pointer-events-none h-6 w-6"
                    draggable={false}
                  />
                </span>
              </div>

              <div className="relative text-center">
                <p className="font-display text-2xl font-bold leading-tight tracking-[-0.02em]">
                  {qrMode === "contacto" ? "Escanéame y guárdame" : "Abre mi tarjeta"}
                </p>
                <p className="mt-1 text-xs text-ink/60">
                  {qrMode === "contacto"
                    ? "Se agrega a tus contactos, sin internet"
                    : CARD.cardUrl.replace(/^https?:\/\//, "")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={flip}
        className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-ink/80 transition-colors hover:text-ink"
      >
        <RotateCw aria-hidden className="dc-spin-hint h-4 w-4 text-lime-deep" />
        {showingBack ? "Toca o desliza para ver el frente" : "Toca o desliza para ver mi QR"}
      </button>
    </div>
  );
}
