import {
  ExtrudeGeometry, Group, Mesh, PerspectiveCamera, Scene, ShaderMaterial,
  Shape, TorusGeometry, Vector2, WebGLRenderer,
} from "three";

// Contornos del isotipo de public/img/LOGOTIPO.png en su espacio de 849 × 1016.
const frame = [
  [8, 8], [548, 8], [821, 280], [692, 521], [849, 719],
  [600, 1008], [313, 1008], [361, 887], [546, 887], [705, 714],
  [592, 592], [466, 592], [497, 474], [576, 474], [678, 305],
  [508, 126], [114, 126], [114, 606], [196, 606], [161, 708],
  [8, 708],
];
const slash = [[369, 343], [433, 343], [290, 810], [215, 810]];

function bevel(outline: number[][], depth: number) {
  const points = outline.map(([x, y]) => new Vector2((x - 424) / 356, (508 - y) / 356));
  const shape = new Shape();
  points.forEach((p, i) => {
    const prev = points[(i + points.length - 1) % points.length];
    const next = points[(i + 1) % points.length];
    const a = p.clone().lerp(prev, 0.065 / prev.distanceTo(p));
    const b = p.clone().lerp(next, 0.065 / next.distanceTo(p));
    if (i === 0) shape.moveTo(a.x, a.y);
    else shape.lineTo(a.x, a.y);
    shape.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  shape.closePath();
  const geo = new ExtrudeGeometry(shape, {
    curveSegments: 5, depth, bevelThickness: 0.035, bevelSize: 0.032, bevelSegments: 5,
  });
  return geo.translate(0, 0, -depth / 2);
}

// Iluminación de estudio procedural. Las franjas se reflejan en los biseles
// al girar el símbolo, sin mapas de entorno ni peticiones de texturas.
const vertex = `
  varying vec3 n;
  varying vec3 eye;
  varying vec3 pos;
  varying vec2 coords;
  void main() {
    vec4 v = modelViewMatrix * vec4(position, 1.);
    n = normalize(normalMatrix * normal);
    eye = -v.xyz;
    coords = uv;
    pos = position;
    gl_Position = projectionMatrix * v;
  }
`;
const alloy = `
  varying vec3 n;
  varying vec3 eye;
  varying vec3 pos;
  uniform float accent;
  uniform float sweep;
  void main() {
    vec3 N = normalize(n);
    vec3 V = normalize(eye);
    vec3 R = reflect(-V, N);
    float edge = pow(1. - max(0., dot(V, N)), 3.);
    float face = smoothstep(.08, .13, pos.z);
    float d = R.y + .42 * R.x + .16 * pos.y + .07 * pos.x;
    float strip = 2. - smoothstep(.0, .16, abs(d + .38)) - smoothstep(.0, .24, abs(d - .6));
    float shine = 1. - smoothstep(.0, .38, abs(pos.x + .5 * pos.y - sweep));
    float l = .13 + .6 * face + .25 * d + .49 * strip + .26 * edge + .52 * shine;
    vec3 chrome = vec3(.95, .98, 1.) * l + vec3(.14, .24, .01) * (1. - face) * max(0., R.x);
    vec3 lime = vec3(.72, .99, .06) * (.5 + .55 * l) + .21 * strip + .2 * shine;
    gl_FragColor = vec4(mix(chrome, lime, accent), 1.);
  }
`;
const ribbed = `
  varying vec3 n;
  varying vec3 eye;
  varying vec2 coords;
  uniform float turn;
  void main() {
    vec3 V = normalize(eye);
    vec3 N = normalize(n);
    vec3 T = normalize(dFdx(-eye) * dFdy(coords.y) - dFdy(-eye) * dFdx(coords.y));
    float rib = (coords.x * 112. + turn) * 6.2831853;
    float detail = 1. - smoothstep(1.8, 5.8, fwidth(rib));
    vec3 M = normalize(N + T * .95 * sin(rib) * detail);
    float ao = .76 + .24 * cos(rib) * detail;
    vec3 key = normalize(vec3(-.55, .87, .5));
    vec3 fill = normalize(vec3(.85, -.38, .12));
    float light = .21 + .68 * max(0., dot(M, key)) + .39 * max(0., dot(M, fill));
    float rim = pow(1. - abs(dot(N, V)), 2.);
    float shine = pow(max(0., dot(M, normalize(V + key))), 18.)
      + .8 * pow(max(0., dot(M, normalize(V + fill))), 24.);
    float back = smoothstep(9., 12., eye.z);
    vec3 pigment = mix(vec3(.53, .75, .005), vec3(.73, 1., .065), light);
    vec3 color = (pigment * (light + .47 * rim) + vec3(.57, .6, .45) * shine) * ao;
    gl_FragColor = vec4(color * (1. - .45 * back), 1.);
  }
`;

export function createOrbit(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const size = Math.min(1050, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)));
  renderer.setSize(size, size, false);
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, .1, 30);
  camera.position.z = 10;
  const logo = new Group();
  const sweep = { value: 0 };
  const turn = { value: 0 };
  const metal = (accent: number) => new ShaderMaterial({
    vertexShader: vertex, fragmentShader: alloy, uniforms: { sweep, accent: { value: accent } },
  });
  const b = new Mesh(bevel(frame, .23), metal(0));
  const bar = new Mesh(bevel(slash, .31), metal(1));
  logo.add(b, bar);
  const ring = new Mesh(new TorusGeometry(2.47, .31, 48, 288), new ShaderMaterial({
    vertexShader: vertex, fragmentShader: ribbed, uniforms: { turn },
  }));
  scene.add(logo, ring);
  return {
    draw(t: number, x: number, y: number) {
      const settle = Math.pow(1 - t, 3);
      const wave = Math.sin(t * Math.PI);
      logo.rotation.set(.08 + settle * .18 + .2 * y, -.12 - .93 * settle + .55 * wave + .32 * x, -.06 - .18 * settle);
      bar.position.z = .62 * settle;
      ring.rotation.set(-.78 - .205 * wave, -.23 * settle + x * .2, .58 - .87 * settle - .11 * wave, "ZXY");
      turn.value = 3.6 * t;
      sweep.value = 6 * t - 3;
      renderer.render(scene, camera);
    },
    dispose() {
      for (const mesh of [b, bar, ring]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
    },
  };
}

// La misma superficie acanalada de la entrada, esta vez ligada al avance
// y al gesto de la persona. Solo se dibuja cuando cambia la pose o el tamaño.
export function createSelectorRing(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(29, 1.25, .1, 30);
  camera.position.z = 10;
  const turn = { value: 0 };
  const ring = new Mesh(new TorusGeometry(2.44, .50, 42, 256), new ShaderMaterial({
    vertexShader: vertex, fragmentShader: ribbed, uniforms: { turn },
  }));
  scene.add(ring);
  let frame = 0;
  let x = 0, y = 0, step = 0;
  let aimX = 0, aimY = 0, destination = 0;
  let last = 0;
  function draw(time: number) {
    frame = 0;
    const dt = Math.min(60, time - last);
    last = time;
    const ease = 1 - Math.exp(-dt / 97);
    x += (aimX - x) * ease;
    y += (aimY - y) * ease;
    step += (destination - step) * ease;
    const sweep = Math.max(-1, Math.min(1, (destination - step) * 2));
    ring.rotation.set(-1.08 + y * .2 + sweep * .09, .09 + x * .27, .52 + x * .09 + sweep * .21, "ZXY");
    turn.value = step * 8 + x * 2;
    renderer.render(scene, camera);
    canvas.dataset.ready = "";
    if (Math.abs(x - aimX) + Math.abs(y - aimY) + Math.abs(destination - step) > .002) queue();
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const width = Math.min(1000, Math.round(canvas.clientWidth * Math.min(1.7, devicePixelRatio)));
    if (!width) return;
    renderer.setSize(width, Math.round(width * .8), false);
    queue();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    tilt(dx: number, dy: number) {
      aimX = Math.max(-1, Math.min(dx, 1));
      aimY = Math.max(-1, Math.min(dy, 1));
      queue();
    },
    advance(direction: number) {
      destination += direction;
      queue();
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      delete canvas.dataset.ready;
      ring.geometry.dispose();
      ring.material.dispose();
      renderer.dispose();
    },
  };
}
