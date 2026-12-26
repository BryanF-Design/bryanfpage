// node scripts/generate-globe-atlas.cjs
// Rasterizamos los polígonos geográficos de dotted-map sin llevar GeoJSON al cliente.
// La distribución CJS incluye los datos, pero no los expone por su API de puntos.
const { readFileSync, writeFileSync } = require("node:fs");
const { dirname, join } = require("node:path");
const { PNG } = require("pngjs");

const packagePath = require.resolve("dotted-map");
const source = readFileSync(packagePath, "utf8");
const data = source.match(/features:\s*(\[[\s\S]+?\])\s*\};/)?.[1];
if (!data) throw new Error("No se encontró el mapa de países de dotted-map");
const countries = JSON.parse(data.replace(/(?<!\d)\.(?=\d)/g, "0."));
const width = 2048;
const height = width / 2;
const ids = new Uint16Array(width * height);
const clients = new Set(["MEX", "ESP", "FRA"]);

// Relleno par-impar en proyección equirectangular. Respeta los lagos y las islas.
function fill(polygon, id) {
  const rows = new Map();
  for (const ring of polygon) {
    const points = ring.map(([lng, lat]) => [width * (lng + 180) / 360, height * (90 - lat) / 180]);
    for (let i = 1; i < points.length; i++) {
      const [x1, y1] = points[i - 1];
      const [x2, y2] = points[i];
      const start = Math.ceil(Math.min(y1, y2) - 0.5);
      const end = Math.max(y1, y2) - 0.5;
      for (let y = start; y < end; y++) {
        if (!rows.has(y)) rows.set(y, []);
        rows.get(y).push(x1 + (y + 0.5 - y1) * (x2 - x1) / (y2 - y1));
      }
    }
  }
  for (const [row, xs] of rows) {
    xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length; i += 2) {
      ids.fill(id, row * width + Math.round(xs[i]), row * width + Math.round(xs[i + 1]));
    }
  }
}
countries.forEach(({ geometry }, i) => {
  const shapes = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  shapes.forEach((polygon) => fill(polygon, i + 1));
});

const atlas = new PNG({ width, height });
for (let i = 0; i < ids.length; i++) {
  const country = ids[i];
  // Rojo: tierra. Verde: fronteras interiores. Azul: los tres mercados del estudio.
  atlas.data[i * 4] = country ? 255 : 0;
  atlas.data[i * 4 + 1] = country && ((ids[i - 1] && country !== ids[i - 1]) ||
    (ids[i - width] && country !== ids[i - width])) ? 255 : 0;
  atlas.data[i * 4 + 2] = clients.has(countries[country - 1]?.id) ? 255 : 0;
  atlas.data[i * 4 + 3] = 255;
}
const target = join(__dirname, "../public/img/brand/globe-atlas.png");
writeFileSync(target, PNG.sync.write(atlas, { colorType: 2, deflateLevel: 9 }));
writeFileSync(join(dirname(target), "globe-atlas.LICENSE.txt"), readFileSync(join(dirname(packagePath), "../LICENSE")));
