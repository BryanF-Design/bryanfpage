// Puntos de referencia para los relojes de cada país, no sedes de clientes.
export const PLACES = [
  { key: "mexico", code: "MX", city: "CDMX", lat: 19.4326, lng: -99.1332, zone: "America/Mexico_City" },
  { key: "spain", code: "ES", city: "Madrid", lat: 40.4168, lng: -3.7038, zone: "Europe/Madrid" },
  { key: "france", code: "FR", city: "Paris", lat: 48.8566, lng: 2.3522, zone: "Europe/Paris" },
] as const;

export type GlobeView = number | "overview" | "free";
export const OVERVIEW = { lat: 27, lng: -51 };
export const CAMERA = { fov: 24.8, cameraZ: 5.2 };
export const PIN_RADIUS = 1.021;

// Proyección de la vista inicial, también para el póster sin WebGL.
const rad = Math.PI / 180;
export const STATIC_PINS = PLACES.map(({ lat, lng }) => {
  const phi = lat * rad;
  const delta = (lng - OVERVIEW.lng) * rad;
  const tilt = OVERVIEW.lat * rad;
  const x = Math.cos(phi) * Math.sin(delta);
  const y = Math.sin(phi) * Math.cos(tilt) - Math.cos(phi) * Math.cos(delta) * Math.sin(tilt);
  const depth = Math.sin(phi) * Math.sin(tilt) + Math.cos(phi) * Math.cos(delta) * Math.cos(tilt);
  const scale = 50 * PIN_RADIUS / ((CAMERA.cameraZ - depth * PIN_RADIUS) * Math.tan(CAMERA.fov * rad / 2));
  return { left: (50 + x * scale).toFixed(2) + "%", top: (50 - y * scale).toFixed(2) + "%" };
});
