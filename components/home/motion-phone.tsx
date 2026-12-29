"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useSyncExternalStore, type ReactNode } from "react";
import { mount, type Controller } from "./motion-runtime";
import "./motion-phone.css";

export type MotionControl = {
  tilt(x: number, y: number): void;
  advance(direction: number, manual?: boolean): void;
};

export type MotionVariant = "a" | "b" | "c";

function connection() {
  return (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
}
function watchData(listener: () => void) {
  const net = connection();
  net?.addEventListener?.("change", listener);
  return () => net?.removeEventListener?.("change", listener);
}

export function useDataSaver() {
  return useSyncExternalStore(watchData, () => !!connection()?.saveData, () => false);
}

type Props = {
  variant: MotionVariant;
  still: boolean;
  children: ReactNode;
};

// El proyecto y la placa son HTML inicial. El motor sólo entra si hay un gesto
// o si se ha solicitado la repetición con ?intro=1.
export const MotionPhone = forwardRef<MotionControl, Props>(
  function MotionPhone({ variant, still, children }, ref) {
    const root = useRef<HTMLSpanElement>(null);
    const motor = useRef<Controller | null>(null);
    useImperativeHandle(ref, () => ({
      tilt(x, y) { motor.current?.aim(x, y); },
      advance(direction, manual = true) { motor.current?.advance(direction, manual); },
    }), []);

    useEffect(() => {
      const host = root.current;
      if (!host) return;
      const api = mount(host, { base: "/bf3/" });
      motor.current = api;
      // Evita marcar la sesión durante el montaje de comprobación de StrictMode.
      let current = true;
      queueMicrotask(() => {
        if (current && new URLSearchParams(location.search).get("intro") === "1") api.enter();
      });
      return () => {
        current = false;
        api.dispose();
        motor.current = null;
      };
    }, [variant]);

    useEffect(() => { motor.current?.still(still); }, [still, variant]);

    return (
      <span ref={root} className="bf3" data-mode={variant} aria-hidden="true">
        <span className="bf3-world">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="bf3-plate" alt="" width="1440" height="1200" draggable={false}
            fetchPriority="high" src={"/bf3/" + variant + "-768.webp"}
            srcSet={"/bf3/" + variant + "-768.webp 768w, /bf3/" + variant + "-1440.webp 1440w"}
            sizes="(max-width: 820px) 96vw, (max-width: 1540px) 50vw, 750px"
          />
          <canvas className="bf3-canvas" width={6} height={5} />
          <span className="bf3-glass">
            {children}
            <span className="bf3-gate">
              <span className="bf3-mark" />
            </span>
            <span className="bf3-camera" />
          </span>
        </span>
      </span>
    );
  }
);
