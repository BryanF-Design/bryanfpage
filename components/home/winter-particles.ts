import { winterFrameBudget, winterLowPower, winterScale } from "@/lib/winter-motion";
import { winterOpacity } from "@/components/sections/winter-state";

// Un lienzo detrás del teléfono. Las partículas se mueven en tres planos,
// con deriva lateral y arrastre. No hay texturas, WebGL ni eventos de bloqueo.
type Spark = {
  x: number; y: number; vx: number; vy: number;
  life: number; age: number; tint: string; size: number;
};
const TAU = Math.PI * 2;
const ice = ["#f6faff", "#e6eaff", "#c6acff", "#f8fdff"];
const lights = ["#e2ff97", "#bafb36", "#b291ff", "#f2eaff"];

export function paintOrbit(canvas: HTMLCanvasElement, celebrate: boolean) {
  const stage = canvas.parentElement;
  const ctx = canvas.getContext("2d");
  if (!stage || !ctx || !("ResizeObserver" in window)) return;
  let width = 0, height = 0, span = 0, count = 0, compact = false;
  let timestamp = 0, t = 0, frame = 0;
  let steer = 0, breeze = 0, lastBurst = -3;
  let mouseX: number | null = null;
  const budget = winterFrameBudget();
  const lowPower = winterLowPower(navigator);
  const sparks: Spark[] = [];
  const grains = Array.from({ length: 74 }, (_, i) => ({
    x: Math.random(), y: Math.random(), phase: Math.random() * TAU,
    layer: i % 3, tint: ice[i % 4], star: i % 11 === 0,
  }));

  function burst() {
    if (!span || t - lastBurst < .8) return;
    lastBurst = t;
    const n = lowPower ? 11 : compact ? 14 : 22;
    for (const side of [-1, 1]) {
      const x = width * (side > 0 ? .79 : .22);
      const y = height * (side > 0 ? .28 : .65);
      for (let i = 0; i < n; i++) {
        const angle = TAU * (i + Math.random() * .4) / n;
        const velocity = (.13 + Math.random() * .23) * span;
        sparks.push({ x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity - span * .05,
          life: .7 + Math.random() * .75, age: 0, size: 1 + Math.random() * 1.4, tint: lights[i % 4] });
      }
    }
  }

  const glint = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.quadraticCurveTo(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.fill();
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const { dt, detail } = budget(now - timestamp);
    const fade = winterOpacity(now);
    if (mouseX !== null) {
      const box = stage.getBoundingClientRect();
      if (box.width) steer = Math.max(-1, Math.min(1, (mouseX - box.left) * 2 / box.width - 1));
      mouseX = null;
    }
    timestamp = now;
    t += dt;
    breeze += (steer - breeze) * (1 - Math.exp(-dt * 3.2));
    ctx.clearRect(0, 0, width, height);
    if (fade <= 0) return;
    // Sedimento luminoso en los bordes. La zona de lectura del proyecto queda libre.
    for (let i = 0; i < count; i++) {
      const p = grains[i];
      const k = .45 + p.layer * .32;
      p.y = (p.y + dt * k * .057) % 1;
      p.x = (p.x + dt * k * (.014 * Math.cos(t + p.phase) + .068 * breeze) + 1) % 1;
      const edge = Math.min(1, Math.min(p.y, 1 - p.y, p.x, 1 - p.x) * 12);
      const middle = Math.min(1, Math.max(0, (Math.abs(p.x - .5) - .1) * 6));
      const weight = p.layer === 0 ? Math.max(0, 2 * detail - 1) : 1;
      if (weight < .025 || !middle) continue;
      ctx.globalAlpha = fade * weight * edge * middle * (.42 + .26 * Math.sin(t * 1.25 + p.phase)) * k;
      ctx.fillStyle = p.tint;
      if (p.star) glint(p.x * width, p.y * height, k * 6);
      else {
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, k * (compact ? 1.45 : 1.8), 0, TAU);
        ctx.fill();
      }
    }
    // Dos trazos opuestos siguen una elipse inclinada, con la estela bajo la pantalla.
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-.49 + .06 * breeze);
    for (const side of [0, Math.PI]) {
      const a = t * .31 + side;
      const rx = width * .47, ry = height * .34;
      const tint = side ? "#bc9aff" : "#caff5f";
      // Una curva con degradado por estela sustituye dieciocho trazos separados.
      const start = a - 1.044;
      const ramp = ctx.createLinearGradient(rx * Math.cos(start), ry * Math.sin(start), rx * Math.cos(a), ry * Math.sin(a));
      ramp.addColorStop(0, tint + "00");
      ramp.addColorStop(.5, tint + "42");
      ramp.addColorStop(1, tint);
      ctx.lineWidth = compact ? .7 : 1;
      ctx.strokeStyle = ramp;
      ctx.globalAlpha = .54 * fade;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, start, a);
      ctx.stroke();
      ctx.fillStyle = tint;
      ctx.globalAlpha = .9 * fade;
      glint(rx * Math.cos(a), ry * Math.sin(a), (compact ? 6 : 9) + Math.sin(t * 2));
    }
    ctx.restore();

    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.age += dt;
      if (p.age >= p.life) {
        sparks.splice(i, 1);
        continue;
      }
      const attenuation = Math.exp(-1.55 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= attenuation;
      p.vy = p.vy * attenuation + span * .19 * dt;
      ctx.globalAlpha = fade * Math.max(0, 1 - (p.age / p.life) ** 2);
      ctx.strokeStyle = p.tint;
      ctx.lineWidth = p.size;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * .045, p.y - p.vy * .045);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const resize = new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width), h = Math.round(entry.contentRect.height);
    if (width === w && height === h) return;
    cancelAnimationFrame(frame);
    width = w;
    height = h;
    span = Math.min(w, h);
    sparks.length = 0;
    if (!span) return;
    compact = width < 550;
    count = lowPower ? (compact ? 26 : 44) : compact ? 36 : grains.length;
    const ratio = lowPower ? winterScale(w, h, 1, 240_000)
      : Math.min(compact ? 1.25 : 1.5, winterScale(w, h, devicePixelRatio, 480_000));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    timestamp = performance.now();
    if (celebrate && t === 0) burst();
    frame = requestAnimationFrame(draw);
  });
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    mouseX = event.clientX;
  };
  const leave = () => { steer = 0; mouseX = null; };
  const key = (event: KeyboardEvent) => {
    if (["Enter", " ", "ArrowLeft", "ArrowRight"].includes(event.key)) burst();
  };
  resize.observe(canvas);
  stage.addEventListener("pointermove", move, { passive: true });
  stage.addEventListener("pointerleave", leave);
  stage.addEventListener("click", burst);
  stage.addEventListener("keydown", key);
  window.addEventListener("bfd:winter-burst", burst);
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerleave", leave);
    stage.removeEventListener("click", burst);
    stage.removeEventListener("keydown", key);
    window.removeEventListener("bfd:winter-burst", burst);
    canvas.width = canvas.width;
  };
}
