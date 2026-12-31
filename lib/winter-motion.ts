// Cabecera y órbita comparten el mismo presupuesto en teléfonos modestos.
export function winterLowPower(device: Pick<Navigator, "hardwareConcurrency"> & { deviceMemory?: number }) {
  return device.hardwareConcurrency <= 4 || (device.deviceMemory ?? 8) <= 4;
}

// La posición sigue el tiempo transcurrido. Ajustar detalle nunca salta un repintado.
export function winterFrameBudget() {
  let pressure = 0;
  let detail = 1;
  return (milliseconds: number) => {
    // Ignorar una demora aislada. El ahorro entra y sale con histéresis.
    const late = milliseconds > 23;
    pressure = Math.min(12, Math.max(0, pressure + (late ? 3 : -1)));
    const dt = Math.max(0, Math.min(milliseconds, 42)) / 1000;
    const target = pressure >= 7 ? .45 : pressure <= 2 ? 1 : detail;
    detail += (target - detail) * (1 - Math.exp(-dt * (target < detail ? 9 : 2)));
    return { dt, detail };
  };
}

// El límite también protege pantallas de escritorio grandes y móviles con DPR 3 o 4.
export function winterScale(width: number, height: number, dpr: number, area: number) {
  return Math.min(dpr || 1, width < 760 ? 1.35 : 1.5, Math.sqrt(area / Math.max(1, width * height)));
}

// Llegar a reposo antes de retirar el lienzo, incluso en una pantalla de 30 Hz.
export function winterFade(remainingMs: number) {
  const t = Math.max(0, Math.min(1, (remainingMs - 65) / 680));
  return t * t * (3 - 2 * t);
}
