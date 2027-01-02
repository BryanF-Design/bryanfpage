"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { Locale } from "@/lib/i18n/locales";
import { winterFrameBudget, winterScale } from "@/lib/winter-motion";
import { useWinter } from "./winter-state";
import { drawCharacter, drawPine } from "./snow-characters";

function mountSnow(canvas: HTMLCanvasElement, newYear: boolean) {
  const bar = canvas.parentElement;
  const ctx = canvas.getContext("2d");
  if (!bar || !ctx) return;

  const logo = bar.querySelector(".bf-logo");
  const nav = bar.querySelector(".studio-desktop");
  const actions = bar.querySelector(".bf-actions");
  const players = Array.from(bar.querySelectorAll<HTMLButtonElement>(".bf-snow-play"), (button, index) =>
    ({ button, index, x: 0, wave: 0, look: 0, throwAt: -10, hitAt: -10 }));
  const shots: { start: number; from: number; to: number; target: typeof players[number] | null }[] = [];
  const step = 5;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  let width = 0, height = 0, maxDepth = 0;
  let depth: Float32Array;
  let peaks: Float32Array;
  let shade: CanvasPattern | CanvasGradient;
  let flakes: { x: number; y: number; lane: number; size: number; phase: number; speed: number }[];
  const spray: { x: number; y: number; vx: number; vy: number; size: number }[] = [];
  let brush = 0, lastMove = 0;
  let pointer: number | null = null;
  let lastScroll = 0, wind = 0, ceiling = 0;
  let moving = false, inView = true;
  const budget = winterFrameBudget();
  const lowPower = navigator.hardwareConcurrency <= 4 ||
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
  let fade = 0, detail = 1;
  let frame = 0, lastTime = 0, elapsed = 0;
  let left = 0, right = 0, size = 0;
  let alternate = false, airborne = false;
  let reaction = 0, changeAt = -1;

  // Textura de nieve en polvo. Se genera una vez por tamaño de barra.
  const makeSnow = () => {
    const tile = document.createElement("canvas");
    tile.width = 256;
    tile.height = height;
    const paint = tile.getContext("2d");
    const gradient = (paint ?? ctx).createLinearGradient(0, height - maxDepth, 0, height);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.5, "#e6ebf8");
    gradient.addColorStop(1, "#b6bfd4");
    if (!paint) return gradient;
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, tile.width, height);
    for (let i = 0; i < tile.width * maxDepth; i++) {
      paint.fillStyle = Math.random() < 0.65 ? "#ffffff70" : "#62709630";
      paint.fillRect(Math.random() * tile.width, height - Math.random() * maxDepth, 1, 1);
    }
    return ctx.createPattern(tile, "repeat-x") ?? gradient;
  };

  // En el teléfono, el espacio libre se reserva para la fecha.
  function measureFigures() {
    if (!logo || !actions) return;
    const logoBox = logo.getBoundingClientRect();
    const gap = actions.getBoundingClientRect().left - logoBox.right;
    if (width >= 1024 && nav) {
      size = Math.min(height * 0.82, logoBox.left * 0.8);
      left = logoBox.left - size / 2 - 3;
      right = width - logoBox.left + size / 2 + 3;
    } else {
      size = left = right = 0;
    }
    for (const p of players) {
      p.x = p.index ? right : left;
      p.button.hidden = size < 44 || !p.x;
      const zone = Math.min(Math.max(44, size), right ? size : gap - 2);
      p.button.style.left = (p.x - zone / 2) + "px";
      p.button.style.width = zone + "px";
      p.button.style.height = size + "px";
    }
  }

  function release() {
    pointer = null;
  }

  // Barrer todo el trayecto evita huecos entre eventos rápidos del puntero.
  function brushSnow(event: PointerEvent) {
    if (!moving || !inView || !width || event.clientY > height || event.clientY < 0) return release();
    if (event.target instanceof Element && event.target.closest("dialog")) return;
    const x = event.clientX;
    const from = pointer ?? x;
    const start = Math.min(from, x);
    const end = Math.max(from, x);
    const limit = Math.min(depth.length, Math.ceil((end + brush) / step) + 1);
    for (let i = Math.max(0, Math.floor((start - brush) / step)); i < limit; i++) {
      const distance = Math.max(start - i * step, i * step - end, 0);
      const next = (distance / brush) ** 2;
      if (next >= depth[i]) continue;
      if (depth[i] - next > Math.random() * 0.3 && spray.length < 76 * detail) {
        const direction = Math.sign(x - from) || Math.sign(i * step - x);
        spray.push({
          x: i * step, y: height - peaks[i] * depth[i],
          vx: direction * (25 + Math.random() * 130), vy: -30 - Math.random() * 95,
          size: Math.random() < 0.08 ? 3.5 : 0.5 + Math.random() * 1.2,
        });
      }
      depth[i] = next;
    }
    pointer = x;
    lastMove = performance.now();
  }

  // Cada impacto rellena el surco justo donde aterriza el copo.
  function settle(index: number) {
    const start = Math.max(0, index - 6);
    const end = Math.min(depth.length - 1, index + 6);
    for (let i = start; i <= end; i++) {
      if (pointer !== null && Math.abs(i * step - pointer) < brush * 0.65) continue;
      const amount = 0.075 * (1 + Math.cos(((i - index) * Math.PI) / 7));
      depth[i] = Math.min(1, depth[i] + amount);
    }
  }

  // La misma cantidad de nieve se reparte entre los dos bordes al bajar.
  const surface = (i: number, share: number) => height + 1 - depth[i] * peaks[i] * share;
  const drawBank = (share: number) => {
    if (share < 0.01) return;
    ctx.beginPath();
    ctx.moveTo(-1, surface(0, share));
    for (let i = 0; i < depth.length - 1; i++) {
      const y = surface(i, share);
      ctx.quadraticCurveTo(i * step, y, (i + 0.5) * step, (y + surface(i + 1, share)) / 2);
    }
    ctx.lineTo(width + 1, surface(depth.length - 1, share));
    ctx.lineTo(width + 1, height + 2);
    ctx.lineTo(-1, height + 2);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  };

  function launch(event: Event) {
    const player = players.find(p => p.button === event.currentTarget);
    if (!player || player.button.hidden || (moving && elapsed - player.throwAt < 0.5)) return;
    player.throwAt = elapsed;
    window.dispatchEvent(new Event("bfd:winter-burst"));
    const target = players[1 - player.index];
    const dir = player.index ? -1 : 1;
    shots.push({
      start: elapsed + 0.21,
      from: player.x + dir * size * 0.4,
      to: right ? target.x : width - 24,
      target: right ? target : null,
    });
  }

  const drawPlayers = (dt: number) => {
    if (size < 30) return;
    if (!newYear && right && size >= 56) {
      ctx.save();
      ctx.translate(Math.max(size * 0.22, left - size * 0.58), height - size * 0.49);
      ctx.scale(size * 0.0048, size * 0.0048);
      drawPine(ctx);
      ctx.restore();
    }
    for (const p of players) {
      if (p.button.hidden) continue;
      const dir = p.index ? -1 : 1;
      const since = elapsed - p.throwAt;
      const swing = Math.sin(Math.PI * clamp(since / 0.46));
      const hit = Math.sin(Math.PI * clamp((elapsed - p.hitAt) / 0.42));
      const near = pointer !== null && Math.abs(pointer - p.x) < size * 1.2;
      const hello = near || p.button.matches(":focus-visible") || since < 1.25;
      const wave = hello || (elapsed + p.index * 3) % 9 < 1.7;
      p.wave += (Number(wave) - p.wave) * (1 - Math.exp(-10 * dt));
      const look = pointer === null ? 0.35 : Math.tanh(dir * (pointer - p.x) / size);
      p.look += (look - p.look) * (1 - Math.exp(-12 * dt));

      const rise = clamp(1 - elapsed * 2 + p.index * 0.25);
      const swap = right ? 0 : clamp(1 - Math.abs(elapsed - changeAt) * 4);
      const lift = Math.max(wind, hit * 0.8);
      const jump = Math.max(swing, p.wave * 0.42, reaction * 0.36);
      const y = height - size - 1 + size * (rise ** 2 + swap ** 2 - jump * 0.07);

      ctx.save();
      ctx.translate(p.x, y);
      ctx.scale(dir * size / 100, size / 100);
      if (newYear) {
        // El mismo gesto de lanzar conserva su trayectoria con un cristal de dos tonos.
        ctx.translate(0, 47);
        ctx.rotate(elapsed * 0.16 + swing * 0.64 + hit * 0.42);
        const radius = 21 + p.wave * 6 + swing * 4;
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          ctx.strokeStyle = i % 2 ? "#bafb36" : "#bda5ff";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -radius);
          ctx.moveTo(-5, -radius * .78);
          ctx.lineTo(0, -radius * .52);
          ctx.lineTo(5, -radius * .78);
          ctx.stroke();
          ctx.rotate(Math.PI / 3);
        }
        ctx.restore();
        continue;
      }
      drawCharacter(ctx, right ? !!p.index : alternate, {
        time: elapsed + 1.7 * p.index, look: p.look, wave: p.wave,
        swing, hit, lift, limeHat: alternate,
      });
      const surprise = Math.max(hello ? p.wave : 0, hit, wind);
      if (surprise > 0.05) {
        ctx.globalAlpha = surprise;
        ctx.translate(32, 28);
        ctx.rotate(0.5);
        ctx.fillStyle = "#ceff20";
        for (const angle of [-0.6, 0, 0.6]) {
          ctx.save();
          ctx.rotate(angle);
          ctx.fillRect(-1.6, -15, 3.2, 8);
          ctx.restore();
        }
      }
      ctx.restore();
    }
  };

  // La bola sale de la mano al final del gesto y sigue un arco de altura fija.
  const drawShots = () => {
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i];
      const t = (elapsed - shot.start) / (right ? 0.94 : 0.66);
      if (t < 0) continue;
      const y0 = height - size * 0.52;
      const y1 = shot.target ? height - size * 0.6 : height - 8;
      if (t >= 1) {
        if (shot.target) shot.target.hitAt = elapsed;
        else changeAt = elapsed + 0.25;
        for (let j = 0; j < 22; j++) {
          spray.push({ x: shot.to, y: y1, vx: 240 * (Math.random() - 0.5),
            vy: 70 - Math.random() * 230, size: 1 + Math.random() * 2.5 });
        }
        shots.splice(i, 1);
        continue;
      }
      for (let tail = 8; tail >= 0; tail--) {
        const u = Math.max(0, t - tail * 0.004);
        const x = shot.from + (shot.to - shot.from) * u;
        const y = y0 + (y1 - y0) * u - 4 * (Math.min(y0, y1) - 10) * u * (1 - u);
        const r = right ? 7 : 5.5;
        ctx.globalAlpha = fade * (tail ? 0.39 * (1 - tail / 9) : 1);
        if (!tail) {
          const ice = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, r);
          ice.addColorStop(0, "#fff");
          ice.addColorStop(0.65, "#f3f7ff");
          ice.addColorStop(1, "#9aaccf");
          ctx.fillStyle = ice;
        } else {
          ctx.fillStyle = "#d8e8ff";
        }
        ctx.beginPath();
        ctx.arc(x, y, r - tail * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const draw = (now: number) => {
    frame = 0;
    if (!moving || !inView || !width || !height) return;
    const stepBudget = budget(now - lastTime);
    const dt = stepBudget.dt;
    detail = stepBudget.detail;
    fade = clamp((elapsed + dt) / .16);
    lastTime = now;
    elapsed += dt;
    if (now - lastMove > 350) release();
    reaction += ((pointer === null ? 0 : 1) - reaction) * (1 - Math.exp(-12 * dt));

    const scroll = window.scrollY;
    wind = clamp(wind * Math.exp(-3 * dt) + Math.max(0, scroll - lastScroll) / 135) * fade;
    lastScroll = scroll;
    ceiling = (ceiling + (clamp(wind * 3) - ceiling) * (1 - Math.exp(-12 * dt))) * fade;
    if (ceiling > 0.7 && !airborne) {
      airborne = true;
      for (let x = 42; x < width; x += 130 + Math.random() * 100) {
        spray.push({ x, y: height, vx: 40 + Math.random() * 65, vy: -245 - Math.random() * 130, size: 3 + Math.random() * 3 });
      }
    }
    if (airborne && ceiling < 0.5) {
      airborne = false;
      changeAt = elapsed + 0.25;
    }
    if (changeAt > 0 && elapsed - dt < changeAt && elapsed >= changeAt) {
      alternate = !alternate;
    }

    ctx.clearRect(0, 0, width, height);
    if (fade > 0) for (const flake of flakes) {
      const { size, phase, speed } = flake;
      const turn = phase + elapsed;
      flake.x += Math.sin(turn * 1.7) * 9 * dt;
      flake.y += (speed - wind * (140 + 3 * speed)) * dt;
      if (pointer !== null) {
        const dx = flake.x - pointer;
        const push = clamp(1 - Math.abs(dx) / brush);
        flake.x += Math.sign(dx || 1) * push * 240 * dt;
        flake.y -= push * 70 * dt;
      }
      flake.x = (flake.x + width) % width;
      const index = Math.round(flake.x / step);
      const ground = surface(index, 1 - ceiling);
      if (flake.y >= ground) {
        settle(index);
        flake.x = ((flake.lane + Math.random()) * width) / flakes.length;
        flake.y = -size;
      } else if (flake.y < -size) {
        flake.y = ground - 1;
      }

      // El contraste baja detrás de las etiquetas de navegación.
      const weight = flake.lane % 3 === 2 ? Math.max(0, 2 * detail - 1) : 1;
      if (weight < .025) continue;
      ctx.globalAlpha = fade * weight * clamp(0.07 + Math.abs(flake.y / height - 0.5) * 2.1);
      ctx.fillStyle = size > 1.2 ? "#ffffffeb" : "#e0efffb0";
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, size, 0, 2 * Math.PI);
      ctx.fill();
      if (size > 1.8 && detail > .55) {
        ctx.fillStyle = "#ffffff3a";
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, size * 1.8, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
    drawPlayers(dt);
    if (fade > 0) drawShots();
    for (let i = spray.length - 1; i >= 0; i--) {
      const ball = spray[i];
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.vy += 330 * dt;
      if (ball.y > height || ball.y < 0) {
        spray.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = fade * clamp(0.15 + Math.abs(ball.y / height - 0.5) * 2.6);
      if (ball.size >= 3 && detail > .65) {
        const light = ctx.createRadialGradient(ball.x - 1, ball.y - 2, 0, ball.x, ball.y, ball.size);
        light.addColorStop(0, "#fff");
        light.addColorStop(1, "#bdc6dc");
        ctx.fillStyle = light;
      } else {
        ctx.fillStyle = "#f4faffb0";
      }
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawBank(1 - ceiling);
    if (ceiling > 0.01) {
      ctx.save();
      ctx.translate(0, height);
      ctx.scale(1, -1);
      drawBank(ceiling);
      ctx.restore();
    }
    if (moving && inView) frame = requestAnimationFrame(draw);
  };

  const observer = new ResizeObserver(entries => {
    const box = entries.find(entry => entry.target === canvas)?.contentRect;
    const w = box ? Math.round(box.width) : width, h = box ? Math.round(box.height) : height;
    if (width === w && height === h) return measureFigures();
    cancelAnimationFrame(frame);
    frame = 0;
    const oldWidth = width, oldHeight = height, oldDepth = depth, oldFlakes = flakes;
    width = w;
    height = h;
    if (!width || !height) {
      for (const p of players) p.button.hidden = true;
      return;
    }
    measureFigures();
    shots.length = 0;
    for (const p of players) p.throwAt = p.hitAt = -10;
    maxDepth = height * (newYear ? 0.065 : height < 80 ? 0.16 : 0.2);
    const scale = winterScale(width, height, lowPower ? 1 : window.devicePixelRatio, lowPower ? 145_000 : 240_000);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    shade = makeSnow();
    brush = Math.min(80, width * 0.14);
    pointer = null;
    depth = new Float32Array(Math.ceil(width / step) + 1);
    for (let i = 0; i < depth.length; i++) {
      depth[i] = oldDepth?.[Math.round(i * (oldDepth.length - 1) / (depth.length - 1))] ?? .04;
    }
    peaks = depth.map((_, i) => maxDepth * (
      0.65 + 0.12 * Math.sin(i / 4.5) + 0.08 * Math.sin(i / 1.7) + Math.random() * 0.15
    ));
    const count = Math.min(lowPower ? 72 : 116, Math.ceil(width / (newYear ? 15 : 10) * (lowPower ? .72 : 1)));
    flakes = Array.from({ length: count }, (_, i) => {
      // Conservar la trayectoria al girar la pantalla. El reloj de la secuencia no se reinicia.
      const old = oldWidth && oldHeight ? oldFlakes?.[i] : undefined;
      if (old) return { ...old, x: old.x * width / oldWidth, y: old.y * height / oldHeight };
      return {
        lane: i, x: ((i + Math.random()) * width) / count, y: Math.random() * (height - 4),
        size: i % 12 === 3 ? 1.9 : .5 + Math.random() * 1.05,
        phase: Math.random() * Math.PI * 2, speed: 14 + Math.random() * 18,
      };
    });
    spray.length = 0;
    lastScroll = window.scrollY;
    wind = ceiling = reaction = 0;
    changeAt = -1;
    airborne = false;
    lastTime = performance.now();
    if (moving && inView) frame = requestAnimationFrame(draw);
  });
  const visibility = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
    if (inView === entry.isIntersecting) return;
    inView = entry.isIntersecting;
    cancelAnimationFrame(frame);
    frame = 0;
    release();
    lastScroll = window.scrollY;
    lastTime = performance.now();
    if (moving && inView && width && height) frame = requestAnimationFrame(draw);
  });
  visibility?.observe(canvas);
  observer.observe(canvas);
  for (const p of players) p.button.addEventListener("click", launch);
  if (actions) observer.observe(actions);
  if (nav) observer.observe(nav);
  if (logo) observer.observe(logo);
  // En pantallas táctiles el navegador puede dirigir el toque al enlace más
  // cercano. Usamos sus coordenadas sin interceptar la navegación ni el scroll.
  window.addEventListener("pointermove", brushSnow, { passive: true });
  window.addEventListener("pointerdown", brushSnow, { passive: true });
  bar.addEventListener("pointerleave", release);
  bar.addEventListener("pointercancel", release);
  const stop = () => {
    visibility?.disconnect();
    observer.disconnect();
    for (const p of players) {
      p.button.removeEventListener("click", launch);
      p.button.hidden = true;
    }
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", brushSnow);
    window.removeEventListener("pointerdown", brushSnow);
    bar.removeEventListener("pointerleave", release);
    bar.removeEventListener("pointercancel", release);
  };
  return { stop, run(active: boolean) {
    if (moving === active) return;
    moving = active;
    cancelAnimationFrame(frame);
    frame = 0;
    lastScroll = window.scrollY;
    lastTime = performance.now();
    if (!active) {
      // En segundo plano no hay repintados ni avance de la simulación. Al volver,
      // conservar posiciones y reiniciar solo el origen del delta evita saltos.
      release();
    } else if (inView && width && height) frame = requestAnimationFrame(draw);
  } };
}

const playLabels: Record<Locale, [string, string]> = {
  es: ["Lanzar una bola de nieve desde la izquierda", "Lanzar una bola de nieve desde la derecha"],
  en: ["Throw a snowball from the left", "Throw a snowball from the right"],
  pt: ["Lançar uma bola de neve da esquerda", "Lançar uma bola de neve da direita"],
  fr: ["Lancer une boule de neige depuis la gauche", "Lancer une boule de neige depuis la droite"],
  de: ["Schneeball von links werfen", "Schneeball von rechts werfen"],
  ja: ["左から雪玉を投げる", "右から雪玉を投げる"],
  zh: ["从左边扔雪球", "从右边扔雪球"],
};

function StudioCalendar({ locale }: { locale: Locale }) {
  const { season, visible } = useWinter();
  const ref = useRef<HTMLTimeElement>(null);
  const previous = useRef<number | null>(null);
  const year = season?.year ?? null;
  useEffect(() => {
    const stamp = ref.current;
    const bar = stamp?.parentElement;
    const logo = bar?.querySelector(".bf-logo");
    const actions = bar?.querySelector(".bf-actions");
    const nav = bar?.querySelector(".studio-desktop");
    if (!stamp || !bar || !logo || !actions || !nav) return;
    const measure = () => {
      const from = logo.getBoundingClientRect().right;
      const links = nav.getBoundingClientRect();
      const to = links.width ? links.left : actions.getBoundingClientRect().left;
      const gap = to - from;
      stamp.hidden = gap < 34;
      stamp.style.left = (from + gap / 2 - bar.getBoundingClientRect().left) + "px";
      stamp.style.setProperty("--year-size", Math.min(34, (gap - 7) / 2.16) + "px");
      stamp.dataset.wide = String(gap >= 142);
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    for (const node of [bar, logo, nav, actions]) observer.observe(node);
    return () => observer.disconnect();
  }, [locale]);
  useEffect(() => {
    // No cargar ni anticipar el siete. Solo entra el carácter que ya corresponde al reloj.
    const digit = ref.current?.querySelector("b");
    if (previous.current === 2026 && year === 2027 && visible && digit?.animate) {
      const swap = digit.animate([
        { transform: "translateY(.28em) rotate(9deg)", opacity: .3 },
        { transform: "translateY(-.05em) rotate(-2deg)", opacity: 1, offset: .7 },
        { transform: "translateY(0) rotate(0)", opacity: 1 },
      ], { duration: 560, easing: "cubic-bezier(.22,.76,.22,1)" });
      previous.current = year;
      return () => swap.cancel();
    }
    previous.current = year;
  }, [year, visible]);
  if (!season || !year) return null;
  const date = new Date(season.localDate + "T12:00:00-06:00");
  const day = date.toLocaleDateString(locale, { day: "2-digit", month: "short", timeZone: "America/Mexico_City" });
  const label = day + " " + year + " · CDMX · " + season.completedHours + "/" + season.totalHours + " h";
  const fraction = (100 * season.progress).toFixed(4) + "%";
  return (
    <time ref={ref} className="bf-calendar" dateTime={season.localDate} hidden
      data-hours={season.completedHours} data-year={year} title={label}
      style={{ "--year-fill": fraction } as CSSProperties}>
      <span className="sr-only">{label}</span>
      <span className="bf-year" aria-hidden="true">
        <span>202<b>{year % 10}</b></span><i />
      </span>
      <span className="bf-calendar-date" aria-hidden="true">{day}<small>CDMX</small></span>
    </time>
  );
}

export function HeaderSnow({ locale }: { locale: Locale }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof mountSnow>>(undefined);
  const { season, visible, headerMounted } = useWinter();
  const showYear = Boolean(season?.year);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !headerMounted) return;
    try { engine.current = mountSnow(canvas, showYear); }
    catch { return; }
    return () => {
      engine.current?.stop();
      engine.current = undefined;
      canvas.width = canvas.width;
    };
  }, [headerMounted, showYear]);
  useEffect(() => { engine.current?.run(visible); }, [headerMounted, showYear, visible]);

  if (!season) return null;
  return (
    <>
      {showYear && <StudioCalendar locale={locale} />}
      {headerMounted && <>
        <canvas ref={ref} className="bf-snow" data-resting={!visible || undefined} aria-hidden />
        {playLabels[locale].map((label, i) => (
          <button key={i} type="button" className="bf-snow-play" hidden disabled={!visible} aria-label={label} />
        ))}
      </>}
    </>
  );
}
