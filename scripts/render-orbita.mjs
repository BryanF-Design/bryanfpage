// A ribbed torus in object space. Project the illuminated surface once into
// a depth buffer; the compositor handles all motion, even without WebGL.
import { writeFileSync } from "node:fs";
function drawOrbit() {
  const width = 1000,
    height = 800;
  const frame = { data: new Uint8ClampedArray(width * height * 4) };
  const depth = new Float32Array(width * height);
  const { sin, cos, max, pow, PI } = Math;
  const tau = PI * 2;
  const t = 1.09,
    c = cos(t),
    s = sin(t);
  const turn = -0.52,
    u = cos(turn),
    v = sin(turn);
  const cross = Array.from({ length: 540 }, (_, i) => {
    const a = (tau * i) / 540;
    return [cos(a), sin(a)];
  });
  // Each rib has a narrow specular ridge and an occluded valley.
  for (let i = 0; i < 3600; i++) {
    const a = (i * tau) / 3600;
    const x = cos(a),
      y = sin(a),
      groove = cos(a * 144);
    const r = 88 + 4 * groove;
    const slope = (576 * sin(a * 144)) / 383;
    const inv = 1 / Math.sqrt(1 + slope * slope);
    const ao = (0.78 + 0.22 * groove) * (0.8 + 0.2 * y);
    for (const [p, q] of cross) {
      const h = 381 + r * p,
        l = x * h,
        m = y * h * c - q * r * s,
        z = 550 + y * h * s + q * r * c;
      const xx = Math.round(500 + l * u - m * v),
        yy = Math.round(400 + l * v + m * u);
      if (xx < 0 || xx >= width - 1 || yy < 0 || yy >= height - 1) continue;
      const index = yy * width + xx;
      const dx = (x * p - y * slope) * inv,
        dy = (y * p + x * slope) * inv;
      const b = dy * c - q * inv * s;
      const nx = dx * u - b * v,
        ny = dx * v + b * u,
        nz = dy * s + q * inv * c;
      const diffuse = max(0, -nx * 0.34 - ny * 0.77 + nz * 0.54);
      const glint =
        pow(max(0, -nx * 0.22 - ny * 0.52 + nz * 0.824), 22) * 0.8 +
        pow(max(0, nx * 0.68 + ny * 0.38 + nz * 0.624), 32) * 0.65;
      const rim = pow(1 - Math.abs(nz), 3) * 0.5;
      const light = (0.28 + 0.76 * diffuse + rim + 0.19 * max(0, nx)) * ao;
      const shine = glint * ao;
      const red = light * 191 + shine * 156,
        green = light * 265 + shine * 145,
        blue = light * 24 + shine * 194;
      // Subpixel coverage for the small gaps between adjacent samples.
      for (let j = 0; j < 4; j++) {
        const k = index + (j & 1) + (j >> 1) * width;
        if (depth[k] >= z) continue;
        depth[k] = z;
        const o = k * 4;
        frame.data[o] = red;
        frame.data[o + 1] = green;
        frame.data[o + 2] = blue;
        frame.data[o + 3] = 255;
      }
    }
  }
  writeFileSync(1, frame.data);
}
// node scripts/render-orbita.mjs | convert -size 1000x800 -depth 8 rgba:- -quality 92 public/img/brand/orbita.webp
drawOrbit();
