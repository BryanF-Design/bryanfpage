"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";

import { CAMERA, OVERVIEW, PIN_RADIUS, PLACES, STATIC_PINS, type GlobeView } from "@/components/three/globe-data";
import { isReducedMotionRequested } from "@/lib/motion-preference";
import { latLngToVec3, requestStageFrame, useThreeStage } from "@/lib/three/stage";

interface Props {
  view: GlobeView;
  paused: boolean;
  pins: RefObject<(HTMLButtonElement | null)[]>;
  onView: (view: GlobeView) => void;
  onReady: (ready: boolean) => void;
}

const rad = Math.PI / 180;
const angles = ({ lat, lng }: { lat: number; lng: number }) => ({
  pitch: lat * rad,
  yaw: -(90 + lng) * rad,
});

// La textura contiene cobertura, fronteras y mercados. El relieve se modela
// en la malla y un bisel más fino sigue cada costa en el sombreado.
function planet(atlas: THREE.Texture) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 256, 128),
    new THREE.ShaderMaterial({
      uniforms: { atlas: { value: atlas } },
      vertexShader: `
        uniform sampler2D atlas;
        varying vec2 mapUv;
        varying vec3 vNormal, vView;
        void main() {
          mapUv = uv;
          float relief = texture2D(atlas, uv).r;
          vec4 eye = modelViewMatrix * vec4(position * (1.0 + relief * .009), 1.0);
          vNormal = normalMatrix * normal;
          vView = -eye.xyz;
          gl_Position = projectionMatrix * eye;
        }
      `,
      fragmentShader: `
        uniform sampler2D atlas;
        varying vec2 mapUv;
        varying vec3 vNormal, vView;
        void main() {
          vec3 map = texture2D(atlas, mapUv).rgb;
          float land = smoothstep(.26,.78,map.r);
          vec3 n = normalize(vNormal);
          vec3 eye = normalize(vView);
          vec3 light = normalize(vec3(-.48,.77,.54));
          float facing = max(0.,dot(n,eye));
          float fresnel = pow(1.-facing, 3.);
          float sun = clamp(dot(n,light)*.48+.50, .0, 1.);
          float gloss = max(dot(n,normalize(light+eye)),0.);
          vec3 sea = mix(vec3(.023,.052,.050), vec3(.21,.28,.255), sun*sun);
          sea += pow(gloss,16.) * vec3(.075,.085,.088);

          // Paralelos y meridianos cada 15°, con líneas de ancho constante.
          vec2 lattice = mapUv*vec2(24.,12.);
          vec2 lines = abs(fract(lattice-.5)-.5)/max(fwidth(lattice),vec2(.0001));
          float grid = 1. - smoothstep(.1,.85,min(lines.x,lines.y));
          sea += vec3(.15,.19,.155)*grid*(.2+.55*facing);

          // Superficie satinada. Las sombras en tierra se mantienen legibles
          // incluso cuando se gira el hemisferio iluminado hacia el borde.
          vec3 soil = mix(vec3(.16,.23,.205), vec3(.67,.71,.63), sun);
          soil += .12 * pow(gloss,10.);
          soil += .025 * sin(720. * mapUv.y) * smoothstep(.5,.8,facing);
          soil *= 1. - map.g*.45;
          soil = mix(soil, vec3(.73,.99,.19)*(.78+.22*sun), smoothstep(.24,.8,map.b));
          vec3 color = mix(sea, soil, land);

          vec2 pixel = vec2(1./2048.,1./1024.);
          float edge = texture2D(atlas,mapUv-pixel).r - texture2D(atlas,mapUv+pixel).r;
          color += edge*vec3(.15,.16,.14);
          color += vec3(.43,.60,.42)*fresnel;
          color += vec3(.12,.15,.11)*pow(1.-facing,1.4);
          gl_FragColor = vec4(color,1.);
        }
      `,
    })
  );
}

// Interpolar sobre la esfera evita que un arco atraviese el océano.
// Madrid y París salen del mismo origen, a distinta altura para poder leer ambos.
function route(a: THREE.Vector3, b: THREE.Vector3, height: number) {
  return new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return a.clone().lerp(b, t).setLength(PIN_RADIUS + height * Math.sin(Math.PI * t));
  }));
}

export function GlobeScene({ view, paused, pins, onReady, onView }: Props) {
  const state = useRef({ view, paused });
  const { containerRef } = useThreeStage({
    ...CAMERA,
    maxDpr: 1.65,
    build: ({ container, scene, camera, renderer }) => {
      // La primera proyección de los rótulos precede a renderer.render().
      camera.updateMatrixWorld();
      const sphere = new THREE.Group();
      scene.add(sphere);
      const angle = angles(OVERVIEW);
      const start = angles(OVERVIEW);
      const canvas = renderer.domElement;
      let live = true;
      let loaded = false;
      let shown = false;
      let time = 0;
      let stale = true;
      let velocity = 0;
      let drag: { id: number; x: number; y: number; moved: boolean } | null = null;

      function redraw() {
        stale = true;
        requestStageFrame(container);
      }
      const atlas = new THREE.TextureLoader().load("/img/brand/globe-atlas.png", () => {
        if (!live) return;
        loaded = true;
        redraw();
      });
      atlas.wrapS = THREE.RepeatWrapping;
      atlas.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      sphere.add(planet(atlas));

      const markers = PLACES.map(({ lat, lng }) => {
        const origin = latLngToVec3(lat, lng, PIN_RADIUS);
        const pin = new THREE.Group();
        pin.position.copy(origin);
        const base = new THREE.Mesh(new THREE.CircleGeometry(.033,32), new THREE.MeshBasicMaterial({color: 0x101111}));
        const dot = new THREE.Mesh(new THREE.CircleGeometry(.020,32), new THREE.MeshBasicMaterial({ color: 0xbafb36 }));
        base.position.z = .023;
        dot.position.z = .025;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(.045, .050, 48),
          new THREE.MeshBasicMaterial({ color: 0xbafb36, transparent: true, depthWrite: false }),
        );
        pin.add(base, dot, ring);
        sphere.add(pin);
        return { origin, pin, ring };
      });
      const routes = markers.slice(1).map(({ origin }, i) => {
        const path = route(markers[0].origin, origin, i === 0 ? .09 : .28);
        const edge = new THREE.Mesh(
          new THREE.TubeGeometry(path, 88, .008, 6, false),
          new THREE.MeshBasicMaterial({ color: 0x101111, transparent: true, depthWrite: false }),
        );
        const line = new THREE.Mesh(
          new THREE.TubeGeometry(path, 88, .0038, 6, false),
          new THREE.MeshBasicMaterial({ color: 0xbafb36, transparent: true }),
        );
        const spark = new THREE.Mesh(
          new THREE.SphereGeometry(.014, 12, 8),
          new THREE.MeshBasicMaterial({ color: 0xf5ffe1 }),
        );
        line.renderOrder = 1;
        sphere.add(edge, line, spark);
        return { path, edge, line, spark };
      });

      function startDrag(event: PointerEvent) {
        if (!event.isPrimary || event.button !== 0) return;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
        canvas.setPointerCapture(event.pointerId);
        velocity = 0;
      }
      function move(event: PointerEvent) {
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moved) {
          if (Math.hypot(dx,dy) < 4) return;
          drag.moved = true;
          state.current.view = "free";
          onView("free");
        }
        const speed = 3 / Math.max(1, container.clientWidth);
        velocity = THREE.MathUtils.clamp(dx * speed * 45, -2.4, 2.4);
        angle.yaw += dx * speed;
        angle.pitch = THREE.MathUtils.clamp(angle.pitch + dy * speed, -1.35, 1.35);
        drag.x = event.clientX;
        drag.y = event.clientY;
        redraw();
      }
      function endDrag(event: PointerEvent) {
        if (event.pointerId !== drag?.id) return;
        drag = null;
        if (event.type === "pointercancel") velocity = 0;
      }
      function lost() {
        shown = false;
        onReady(false);
        pins.current?.forEach((pin, index) => {
          if (!pin) return;
          Object.assign(pin.style, STATIC_PINS[index], { visibility: "visible" });
        });
      }

      canvas.addEventListener("pointerdown", startDrag);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointercancel", endDrag);
      canvas.addEventListener("lostpointercapture", endDrag);
      canvas.addEventListener("webglcontextlost", lost);
      canvas.addEventListener("webglcontextrestored", redraw);
      const projected = new THREE.Vector3();
      const inverse = new THREE.Quaternion();
      let previous: GlobeView | null = null;
      let previousSize = 0;
      let still = false;

      function tick(dt: number) {
        if (!loaded || renderer.getContext().isContextLost()) return false;
        const { view: focus, paused: stop } = state.current;
        const reduced = isReducedMotionRequested();
        const fixed = stop || reduced;
        const size = canvas.width;
        if (fixed && still && !stale && previous === focus && previousSize === size) return false;
        const changed = previous !== focus;
        previous = focus;
        previousSize = size;
        still = fixed;
        stale = false;
        if (!fixed) time += dt;
        if (focus !== "free" && (changed || !fixed)) {
          const target = focus === "overview" ? start : angles(PLACES[focus]);
          const drift = focus === "overview" && !fixed ? .095 * Math.sin(time * .26) : 0;
          const delta = target.yaw + drift - angle.yaw;
          const mix = fixed ? 1 : 1 - Math.exp(-dt * 5.5);
          angle.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * mix;
          angle.pitch += (target.pitch - angle.pitch) * mix;
          velocity = 0;
        } else if (!drag && !fixed && focus === "free") {
          angle.yaw += velocity * dt;
          velocity *= Math.exp(-5 * dt);
        }
        sphere.rotation.set(angle.pitch, angle.yaw, 0);
        inverse.copy(sphere.quaternion).invert();
        markers.forEach(({ origin, pin, ring }, i) => {
          pin.quaternion.copy(inverse);
          const phase = (time * .52 + i * .34) % 1;
          ring.scale.setScalar(1 + .7 * phase);
          ring.material.opacity = (1 - phase) * (focus === i ? .95 : .54);
          const node = pins.current?.[i];
          if (!node) return;
          projected.copy(origin).applyQuaternion(sphere.quaternion);
          const front = projected.z > .28;
          projected.project(camera);
          const visible = front && Math.abs(projected.y) < .7;
          node.style.visibility = visible ? "visible" : "hidden";
          if (!visible) return;
          node.style.left = (50 + projected.x * 50).toFixed(2) + "%";
          node.style.top = (50 - projected.y * 50).toFixed(2) + "%";
        });
        routes.forEach(({ path, edge, line, spark }, i) => {
          const active = typeof focus !== "number" || focus === 0 || focus === i + 1;
          edge.material.opacity = active ? .32 : .1;
          line.material.opacity = active ? 1 : .35;
          spark.visible = active;
          path.getPoint((time * .17 + i * .47 + .25) % 1, spark.position);
        });
        if (!shown) {
          shown = true;
          onReady(true);
        }
      }

      return {
        tick,
        dispose() {
          live = false;
          canvas.removeEventListener("pointerdown", startDrag);
          canvas.removeEventListener("pointermove", move);
          canvas.removeEventListener("pointercancel", endDrag);
          canvas.removeEventListener("lostpointercapture", endDrag);
          canvas.removeEventListener("webglcontextlost", lost);
          canvas.removeEventListener("webglcontextrestored", redraw);
          atlas.dispose();
        },
      };
    },
  });

  useEffect(() => {
    state.current = { view, paused };
    requestStageFrame(containerRef.current);
  }, [view, paused, containerRef]);

  return <div ref={containerRef} aria-hidden="true" />;
}
