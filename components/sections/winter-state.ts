"use client";

import { useSyncExternalStore } from "react";
import { isReducedMotionRequested, subscribeReducedMotionPreference } from "@/lib/motion-preference";
import { winterFade } from "@/lib/winter-motion";
import { nextWinterTick, winterAt, WINTER_END, WINTER_ENABLED, SNOW_MILLISECONDS, type Winter } from "@/lib/winter-edition";

type State = {
  season: Winter | null;
  allowed: boolean;
  visible: boolean;
  headerMounted: boolean;
  playing: boolean;
  sparkle: boolean;
};
const empty: State = { season: null, allowed: false, visible: false, headerMounted: false, playing: false, sparkle: false };
const listeners = new Set<() => void>();
let state = empty;
let shutdown: (() => void) | undefined;
let opening = false;
let beginsAt = 0, endsAt = 0;

// Tiempo de rAF y performance.now comparten origen. El reloj civil no marca la animación.
export function winterOpacity(timestamp: number) {
  return Math.min(1, Math.max(0, (timestamp - beginsAt) / 160)) * winterFade(endsAt - timestamp);
}

function canPaint() {
  if (typeof ResizeObserver === "undefined") return false;
  try { return Boolean(document.createElement("canvas").getContext("2d")); }
  catch { return false; }
}

function start() {
  if (!WINTER_ENABLED || Date.now() >= WINTER_END) return;
  const forced = matchMedia("(forced-colors: active)");
  const drawable = canPaint();
  const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
  // La repetición 3D marca data-open en una microtarea tras hidratar. Reservar el primer
  // fotograma solo en esa variante evita gastar la ráfaga antes de recibir la señal.
  let waitingForReplay = new URLSearchParams(location.search).get("intro") === "1" &&
    Boolean(document.querySelector(".bf-stage .bf3"));
  let firstFrame = 0;
  let timer = 0;
  let seen: Winter["phase"] | undefined;
  let stopAt = 0, fadeUntil = 0;
  let sparkle = false;
  // Dejar que terminen la hidratación y el trabajo inicial de la placa 3D.
  // Esperar una cadencia estable solo en el primer arranque, con tope en equipos lentos.
  let ready = false, pending = 0, started = 0, stable = 0, previous = 0;
  function settle(timestamp: number) {
    if (!previous || timestamp - previous > 38) stable = timestamp;
    previous = timestamp;
    if (timestamp - stable < 280 && timestamp - started < 1000) {
      pending = requestAnimationFrame(settle);
      return;
    }
    pending = 0;
    ready = true;
    refresh();
  }
  const refresh = (event?: Event) => {
    window.clearTimeout(timer);
    const now = Date.now();
    const season = winterAt(now);
    const root = document.documentElement.classList;
    const allowed = Boolean(season && drawable && !isReducedMotionRequested() && !forced.matches &&
      !connection?.saveData && !root.contains("a11y-contrast"));
    const entering = waitingForReplay || opening || root.contains("studio-show") ||
      root.contains("bf3-start") || Boolean(document.querySelector(".bf-stage .bf3[data-open]"));
    const available = allowed && !entering && !document.hidden && !root.contains("menu-open");
    const tick = performance.now();
    const request = event?.type === "bfd:winter-burst";
    if (available && request) ready = true;
    if (!available || ready) {
      cancelAnimationFrame(pending);
      pending = 0;
    } else if (!pending) {
      started = tick;
      previous = 0;
      pending = requestAnimationFrame(settle);
    }
    const visible = available && ready;
    // La cabecera se mueve mientras sea visible. En otra pestaña se conserva el mismo
    // lienzo en reposo. Al desactivar el movimiento, solo se desvanece el último dibujo.
    if (allowed || !season || entering || forced.matches) fadeUntil = 0;
    else if (state.visible) fadeUntil = tick + 180;
    const suspended = document.hidden && allowed && state.headerMounted && !entering;
    const headerMounted = visible || suspended || fadeUntil > tick;

    // Solo el destello alrededor del teléfono termina automáticamente. El scroll no lo reinicia.
    if (!visible) {
      // Si la apertura interrumpe el arranque, la primera ráfaga queda pendiente.
      // Cerrar el menú, volver de otra pestaña o hacer scroll no genera otra ráfaga.
      if (entering && !sparkle && stopAt > tick) seen = undefined;
      stopAt = 0;
    } else if (request || seen !== season?.phase) {
      seen = season?.phase;
      if (tick >= stopAt || !request) {
        beginsAt = tick;
        sparkle = request;
      }
      stopAt = tick + SNOW_MILLISECONDS;
    }
    endsAt = stopAt;
    const playing = visible && stopAt > tick;
    state = { season, allowed, visible, headerMounted, playing, sparkle: playing && sparkle };
    listeners.forEach(listener => listener());
    const wait = nextWinterTick(now, allowed);
    if (wait === null) return detach();
    if (!document.hidden) {
      const remaining = Math.max(1, Math.ceil(stopAt - tick));
      const next = playing ? Math.min(wait, remaining) : wait;
      timer = window.setTimeout(refresh, fadeUntil > tick ? Math.min(next, Math.ceil(fadeUntil - tick)) : next);
    }
  };
  const stopMotion = subscribeReducedMotionPreference(() => refresh());
  const detach = () => {
    cancelAnimationFrame(firstFrame);
    cancelAnimationFrame(pending);
    window.clearTimeout(timer);
    stopMotion();
    forced.removeEventListener("change", refresh);
    connection?.removeEventListener("change", refresh);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pageshow", refresh);
    window.removeEventListener("bfd:winter-setting", refresh);
    window.removeEventListener("bfd:winter-burst", refresh);
  };
  forced.addEventListener("change", refresh);
  connection?.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("bfd:winter-setting", refresh);
  window.addEventListener("bfd:winter-burst", refresh);
  if (waitingForReplay) firstFrame = requestAnimationFrame(() => {
    waitingForReplay = false;
    refresh();
  });
  refresh();
  return detach;
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) shutdown = start();
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      shutdown?.();
      state = empty;
      opening = false;
      beginsAt = endsAt = 0;
    }
  };
}

export function setWinterOpening(next: boolean) {
  if (opening === next) return;
  opening = next;
  window.dispatchEvent(new Event("bfd:winter-setting"));
}

export function useWinter() {
  return useSyncExternalStore(subscribe, () => state, () => empty);
}
