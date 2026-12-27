"use client";

import { useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, MapPin, QrCode, Rotate3D } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { CARD } from "@/lib/contact-card";
import { useReducedMotionPreference } from "@/lib/motion-preference";
import styles from "./digital-card.module.css";

type Gesture = { id: number; x: number; y: number; width: number; moved: boolean };

export function FlipCard({ qrContactSvg, qrLinkSvg }: { qrContactSvg: string; qrLinkSvg: string }) {
  const [angle, setAngle] = useState(0);
  const [qrMode, setQrMode] = useState<"contacto" | "enlace">("contacto");
  const drag = useRef<Gesture | null>(null);
  const ignoreClick = useRef(false);
  const pass = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPreference();
  const back = angle % 360 !== 0;

  function flip(direction = 1) {
    setAngle((a) => a + direction * 180);
    trackEvent("card_flip");
  }

  function reset() {
    drag.current = null;
    const node = pass.current;
    if (!node) return;
    delete node.dataset.dragging;
    for (const key of ["--drag", "--rx", "--ry", "--glint-x", "--glint-y"]) node.style.removeProperty(key);
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const node = pass.current;
    if (!node || !e.isPrimary) return;
    const g = drag.current;
    if (!g) {
      if (!back && !reduced && e.pointerType === "mouse") {
        const box = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width;
        const y = (e.clientY - box.top) / box.height;
        node.style.setProperty("--glint-x", x * 100 + "%");
        node.style.setProperty("--glint-y", y * 100 + "%");
        node.style.setProperty("--rx", (0.5 - y) * 10 + "deg");
        node.style.setProperty("--ry", (x - 0.5) * 13 + "deg");
      }
      return;
    }
    if (g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) <= 7 && !g.moved) return;
    ignoreClick.current = true;
    if (!g.moved && Math.abs(dy) > Math.abs(dx)) {
      reset();
      return;
    }
    g.moved = true;
    if (!reduced) {
      node.dataset.dragging = "true";
      node.style.setProperty("--drag", Math.max(-173, Math.min(173, dx * 210 / g.width)) + "deg");
    }
  }

  return (
    <div className={styles.holder}>
      <div ref={pass} className={styles.perspective} data-back={back}>
        <div className={styles.pass} style={{ transform: `rotateX(var(--rx,0deg)) rotateY(calc(${angle}deg + var(--drag,0deg) + var(--ry,0deg)))` }}>
          <div className={styles.front} aria-hidden={back}>
            <img className={styles.ribbon} src="/img/brand/orbita.webp" srcSet="/img/brand/orbita-m.webp 820w, /img/brand/orbita.webp 1380w" sizes="(max-width: 790px) 126vw, 640px" width="1380" height="1159" alt="" draggable={false} />
            <img className={styles.portrait} src="/img/brand/bryan-hero.webp" width="704" height="1184" fetchPriority="high" alt="" draggable={false} />
            <div className={styles.number}>
              <img src="/img/brand/monograma.webp" width="1120" height="1120" alt="" draggable={false} />
              <span><MapPin size={14} aria-hidden /> CDMX</span>
            </div>
            <div className={styles.identity}>
              <h1 id="card-name">{CARD.firstName} <em>{CARD.lastName}</em></h1>
              <p>{CARD.role}</p>
            </div>
            <span className={styles.scan}><QrCode aria-hidden /></span>
          </div>
          <div className={styles.back} aria-hidden={!back}>
            <p>{qrMode === "contacto" ? "Guarda mi contacto" : "Abre mi tarjeta"}</p>
            <div className={styles.qr} role="img"
              aria-label={qrMode === "contacto" ? "Código QR del contacto de " + CARD.fullName : "Código QR para abrir " + CARD.cardUrl}
              dangerouslySetInnerHTML={{ __html: qrMode === "contacto" ? qrContactSvg : qrLinkSvg }} />
            <small>{qrMode === "contacto" ? "Escanea con tu cámara, incluso sin internet." : CARD.cardUrl.replace(/^https?:\/\//, "")}</small>
          </div>
        </div>
        <button type="button" className={styles.turn}
          aria-label={back ? "Voltear tarjeta para ver el frente" : "Voltear tarjeta para ver el código QR"}
          aria-pressed={back}
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return;
            ignoreClick.current = false;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, width: e.currentTarget.clientWidth, moved: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={move}
          onPointerLeave={() => { if (!drag.current) reset(); }}
          onPointerUp={e => {
            const g = drag.current;
            if (!g || e.pointerId !== g.id) return;
            const dx = e.clientX - g.x;
            if (Math.hypot(dx, e.clientY - g.y) > 7) ignoreClick.current = true;
            if (g.moved && Math.abs(dx) >= g.width * .18) flip(Math.sign(dx));
            reset();
          }}
          onPointerCancel={() => { ignoreClick.current = true; reset(); }}
          onLostPointerCapture={reset}
          onClick={e => { if (e.detail === 0 || !ignoreClick.current) flip(); }}
        />
      </div>
      <div className={styles.under}>
        <button type="button" onClick={() => flip()} className={styles.hint}>
          {back ? <ArrowLeft aria-hidden size={18} /> : <Rotate3D aria-hidden size={19} />}
          {back ? "Volver" : "Toca o desliza para ver mi QR"}
        </button>
        {back && <div className={styles.tabs} role="group" aria-label="Contenido del QR">
          {(["contacto", "enlace"] as const).map(mode => (
            <button key={mode} type="button" aria-pressed={qrMode === mode} onClick={() => setQrMode(mode)}>{mode === "contacto" ? "Contacto" : "Enlace"}</button>
          ))}
        </div>}
      </div>
    </div>
  );
}
