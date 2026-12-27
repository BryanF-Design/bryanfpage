// Cada personaje mide 100 unidades desde el pompón hasta los pies.
// La cabeza, el gorro y los brazos giran alrededor de sus propias articulaciones.
type Pose = {
  time: number;
  look: number;
  wave: number;
  swing: number;
  hit: number;
  lift: number;
  limeHat: boolean;
};

type Paint = string | CanvasGradient;

const shapes = new Map<string, Path2D>();
function shape(ctx: CanvasRenderingContext2D, color: Paint, d: string) {
  let path = shapes.get(d);
  if (!path) {
    path = new Path2D(d);
    shapes.set(d, path);
  }
  ctx.fillStyle = color;
  ctx.fill(path);
}

function oval(ctx: CanvasRenderingContext2D, color: Paint, x: number, y: number, rx: number, ry = rx) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function velvet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number,
  light: string, base: string, shade: string) {
  const paint = ctx.createRadialGradient(x, y, 0, x, y, r);
  paint.addColorStop(0, light);
  paint.addColorStop(0.62, base);
  paint.addColorStop(1, shade);
  return paint;
}

export function drawPine(ctx: CanvasRenderingContext2D) {
  for (let i = 2; i >= 0; i--) {
    ctx.save();
    ctx.translate(0, 20 * i);
    ctx.scale(0.58 + i * 0.2, 1);
    shape(ctx, "#274944", "M0 0 Q-14 33 -42 52 Q0 67 42 52 Q14 33 0 0");
    shape(ctx, "#cedbea", "M0 0 Q-13 30 -38 46 Q-22 47 -15 41 Q-9 57 5 43 Q21 51 37 44 Q13 30 0 0");
    shape(ctx, "#fff", "M0 0 Q-7 30 -35 45 Q-10 40 0 23 Q8 39 30 39 Q12 27 0 0");
    oval(ctx, i === 1 ? "#fb3843" : "#ceff40", i === 1 ? 13 : -14, 45, 4);
    ctx.restore();
  }
}

export function drawCharacter(ctx: CanvasRenderingContext2D, santa: boolean, pose: Pose) {
  const { time, look, wave, swing, hit, lift, limeHat } = pose;
  const breath = Math.sin(time * 3.2);
  const snow = (x: number, y: number, r: number) => velvet(ctx, x, y, r, "#fff", "#f5f6ff", "#99abcb");
  const red = (x: number, y: number, r: number) => velvet(ctx, x, y, r, "#ff6654", "#ec2333", "#980d28");
  const lime = (x: number, y: number, r: number) => velvet(ctx, x, y, r, "#efff78", "#bdf417", "#649100");
  const ink = "#201d32";
  const scarf = limeHat ? red : lime;
  const dot = (color: Paint, x: number, y: number, rx: number, ry = rx) => oval(ctx, color, x, y, rx, ry);
  const fill = (color: Paint, d: string) => shape(ctx, color, d);

  ctx.save();
  ctx.translate(0, 98);
  ctx.rotate(0.023 * breath - 0.16 * hit + 0.14 * swing);
  ctx.scale(1 + 0.08 * hit, 1 + 0.014 * breath - 0.11 * hit);
  ctx.translate(0, -98);

  // Las manos son independientes. La del fondo saluda y la otra lanza.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(18 * side, 68);
    ctx.scale(side, 1);
    const gesture = side < 0 ? wave * (0.85 + 0.46 * Math.sin(time * 16)) : swing * 1.28;
    ctx.rotate((santa ? 0.54 : -0.2) - gesture - lift - 0.85 * hit + 0.11 * breath);
    if (santa) {
      dot(red(4, -4, 19), 9, 0, 13, 8.5);
      dot(snow(17, -4, 15), 18, 0, 4, 8.5);
      dot(lime(23, -4, 13), 26, 0, 7, 6.5);
      dot("#c4f635", 24, -5, 3, 4.8);
    } else {
      fill("#965938", "M-2 -2 L19 -2 L25 -9 Q29 -10 28 -6 L23 -1 L30 -2 Q34 0 30 2 L23 3 L27 8 Q26 12 23 10 L17 3 L-2 2Z");
      fill("#edb582", "M-2 -2 L19 -2 L25 -9 L20 0 L0 0Z");
    }
    ctx.restore();
  }

  if (santa) {
    dot(ink, -13, 96, 11, 5);
    dot(ink, 13, 96, 11, 5);
    dot(snow(-6, 89, 35), 0, 90, 28, 8);
    dot(red(-9, 69, 40), 0, 74, 28, 21);
    fill(ink, "M-28 76 Q0 82 28 76 L27 84 Q0 90 -27 84Z");
    dot("#ffce53", 4, 83, 7.5, 6);
    dot(ink, 4, 83, 4, 3);
  } else {
    dot(snow(-8, 66, 42), 0, 76, 27, 24);
    for (const y of [75, 86]) dot(ink, 7, y, 3.3);
    ctx.save();
    ctx.translate(-15, 61);
    ctx.rotate(0.6 + 0.16 * Math.sin(time * 5) + lift * 0.7);
    fill(scarf(-3, 7, 35), "M-6 0 Q-9 18 -4 29 L1 27 L4 30 L10 27 Q4 13 8 0Z");
    fill("#fff7", "M-6 20 L7 18 L8 22 L-5 24Z");
    ctx.restore();
  }

  ctx.translate(0, 60);
  ctx.rotate(0.06 * Math.sin(time * 2.8 + 0.5) + look * 0.1 - wave * 0.15 + hit * 0.24);
  ctx.translate(0, -60);
  if (santa) {
    dot(snow(-8, 37, 42), 0, 46, 30, 27);
    dot(velvet(ctx, -4, 32, 34, "#ffe1b0", "#ffb481", "#c96147"), 1, 39, 25, 19);
    for (let i = -2; i <= 2; i++) dot(snow(8 * i - 3, 51, 24), 9 * i, 62 - i * i * 2.3, 11);
  } else {
    dot(scarf(-7, 57, 35), 0, 60, 26, 8);
    dot(snow(-8, 32, 41), 0, 40, 26, 21);
  }

  ctx.save();
  ctx.translate(2 + 5 * look, 0);
  const blink = time % 3.36 < 0.115 || hit > 0.3;
  for (const side of [-1, 1]) {
    const x = side * 11;
    dot(santa ? "#ff705b" : "#ffa1a1", side * 17, 46, 5.1, 3.1);
    if (santa) dot("#fff", x, 32, 5.8, 2.8);
    if (blink) {
      ctx.save();
      ctx.translate(x, 40);
      fill(ink, "M-5 1 Q0 -8 5 1 Q5 4 2 2 Q0 -1 -2 2 Q-5 4 -5 1");
      ctx.restore();
    } else {
      dot(ink, x, 39, 3.55, 4.7);
      dot("#fff", x - 0.9 + look, 37.6, 1.35);
    }
  }
  if (santa) {
    dot("#72142a", 0, 56, 6, 3.4 + wave * 3);
    dot("#f46065", 0, 58, 3, 1.7);
    fill("#fff", "M0 47 Q-9 40 -22 54 Q-8 59 0 52 Q8 59 22 54 Q9 40 0 47");
    dot(velvet(ctx, -1, 42, 10, "#ffc7a1", "#fa866b", "#b84339"), 0, 46, 7.3, 5.3);
  } else {
    fill(ink, "M-8 49 Q0 56 9 49 Q3 62 -6 53Z");
    fill("#ff8621", "M-3 43 Q-1 40 14 45 Q-4 52 -3 43");
    fill("#ffbf46", "M-3 43 Q-1 40 14 45 L-3 45");
  }
  ctx.restore();

  // Al subir la nieve, el gorro se separa de la cabeza y vuelve a caer.
  ctx.translate(0, 25 - 10 * lift);
  ctx.rotate(-0.09 + 0.065 * breath - 0.25 * lift);
  if (limeHat && !santa) {
    dot(lime(-7, -14, 37), 0, -4, 25, 17);
    dot(lime(-4, -23, 14), 0, -20, 8);
    dot(lime(-7, -5, 39), 0, 1, 28, 6.5);
    for (let i = -4; i <= 4; i++) dot("#57770955", i * 5.4, 1, 1, 5);
  } else {
    fill(red(4, -18, 39), "M25 1 Q17 -28 -10 -21 Q-29 -18 -34 -4 Q-28 -10 -21 -6 L-23 1Z");
    fill("#ff9a795e", "M-15 -10 Q-5 -24 10 -15 Q1 -15 -15 -10");
    dot(snow(-9, -4, 40), 0, 0, 28, 6.7);
    dot(snow(-36, -7, 13), -34 - 3 * Math.sin(time * 4), -3 - 8 * lift + 2 * breath, 7.4);
  }
  ctx.restore();
}
