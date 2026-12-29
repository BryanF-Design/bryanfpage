import { studioSeason } from "./season";

/** Campaña de un solo invierno. Medianoches de Ciudad de México (UTC−06 en estas fechas). */
export const WINTER_ENABLED = true;
export const WINTER_START = Date.parse("2026-12-01T00:00:00-06:00");
export const COUNTDOWN_START = Date.parse("2026-12-26T00:00:00-06:00");
export const SNOW_MILLISECONDS = 4200;
export const NEW_YEAR = Date.parse("2027-01-01T00:00:00-06:00");
export const WINTER_END = Date.parse("2027-01-07T00:00:00-06:00");

export function winterAt(ms: number, enabled = WINTER_ENABLED) {
  if (!enabled || !Number.isFinite(ms) || ms < WINTER_START || ms >= WINTER_END) return null;
  const season = studioSeason(new Date(ms));
  const seconds = Math.max(0, Math.ceil((NEW_YEAR - ms) / 1000));
  const span = NEW_YEAR - COUNTDOWN_START;
  const elapsed = Math.min(span, Math.max(0, ms - COUNTDOWN_START));
  const progress = elapsed / span;
  // Esta única campaña se celebra en UTC−06. La fecha del visitante no cambia el día del rótulo.
  const localDate = new Date(ms - 6 * 3600_000).toISOString().slice(0, 10);
  return {
    ...season,
    year: season.year === null ? null : Number(localDate.slice(0, 4)),
    localDate,
    progress,
    completedHours: Math.floor(elapsed / 3600_000),
    totalHours: span / 3600_000,
    phase: season.year === null ? "snow" as const : seconds > 0 ? "countdown" as const : "celebration" as const,
    seconds,
  };
}

export type Winter = NonNullable<ReturnType<typeof winterAt>>;

// Programar en el límite de reloj evita sumar retrasos. Al salir de la edición
// no quedan intervalos. El último minuto solo cuenta segundos si hay movimiento.
export function nextWinterTick(now: number, moving: boolean) {
  if (!WINTER_ENABLED || now >= WINTER_END || !Number.isFinite(now)) return null;
  if (now < WINTER_START) return Math.min(WINTER_START - now, 86400000);
  if (now >= NEW_YEAR) return Math.min(WINTER_END - now, 86400000 - (now - NEW_YEAR) % 86400000);
  const interval = moving && NEW_YEAR - now <= 60_000 ? 1000 : 60_000;
  return interval - now % interval;
}

export function timeLeft(seconds: number) {
  if (seconds <= 60) return String(Math.max(1,Math.ceil(seconds))) + " s";
  const minutes = Math.ceil(seconds / 60);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  const pad = (n: number) => String(n).padStart(2, "0");
  return [days ? days + " d" : "", days || hours ? pad(hours) + " h" : "", pad(minutes % 60) + " min"].filter(Boolean).join(" ");
}
