import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LOCALES } from "../lib/i18n/locales";
import { galleryOrder, GALLERY_SIZE, participationLinks } from "../lib/portfolio-directory";
import { projects } from "../lib/projects";
import { studioProjects, studioShot } from "../lib/studio-projects";

test("El índice conserva todas las fichas y reserva una imagen para cada página posible", () => {
  for (let size = 0; size <= 60; size++) {
    for (let photos = 0; photos <= size; photos++) {
      const items = Array.from({ length: size }, (_, id) => ({ id, image: id < photos ? "webp" : undefined }));
      const ordered = galleryOrder(items);
      assert.equal(ordered.length, size);
      for (const illustrated of [false, true]) {
        const group = (item: typeof items[number]) => Boolean(item.image) === illustrated;
        assert.deepEqual(ordered.filter(group), items.filter(group));
      }
      for (let page = 0; page * GALLERY_SIZE < size && page < photos; page++) {
        assert.ok(ordered[page * GALLERY_SIZE].image);
      }
    }
  }
});

test("Las incorporaciones del estudio tienen URL pública única, crédito y textos en los siete idiomas", () => {
  const key = (url: string) => {
    const { hostname, pathname } = new URL(url);
    return hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "");
  };
  const urls = new Set([...projects, ...participationLinks].map((p) => key(p.url)));
  const ids = new Set(["cortmart", ...projects.map((p) => p.slug)]);
  // Los dos conceptos tienen ficha independiente y no son encargos del estudio.
  const concepts = readFileSync("components/pages/concepts.tsx", "utf8");
  for (const p of studioProjects) {
    assert.match(p.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(!p.id.startsWith("sitio-") && !ids.has(p.id) && !concepts.includes('id: "' + p.id + '"'));
    assert.ok(!urls.has(key(p.url)) && !concepts.includes(key(p.url)));
    const u = new URL(p.url);
    assert.equal(u.protocol, "https:");
    assert.ok(!u.username && !u.password && !u.search && !u.hash && !u.port);
    assert.match(u.hostname, /[.][a-z]{2,}$/);
    assert.doesNotMatch(u.pathname, /\/(admin|login|private|panel|dashboard|preview)(\/|$)/i);
    assert.ok(p.name.trim() && p.credit.trim());
    assert.equal(new Date(p.captured).toISOString().slice(0, 10), p.captured);
    for (const locale of LOCALES) assert.ok(p.description[locale].trim());
    urls.add(key(p.url));
    ids.add(p.id);
  }
});

test("Cada ficha nueva dispone de dos capturas WebP distintas", () => {
  for (const project of studioProjects) {
    const images = (["escritorio", "movil"] as const).map((device) => {
      const data = readFileSync("public" + studioShot(project, device));
      assert.equal(data.toString("ascii", 0, 4), "RIFF");
      assert.equal(data.toString("ascii", 8, 12), "WEBP");
      assert.equal(data.readUInt32LE(4) + 8, data.length);
      return data;
    });
    assert.ok(!images[0].equals(images[1]));
  }
});
