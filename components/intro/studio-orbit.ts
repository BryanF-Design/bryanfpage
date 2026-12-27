import {
  ExtrudeGeometry, Group, Mesh, PerspectiveCamera, Scene, ShaderMaterial,
  Shape, Vector2, WebGLRenderer,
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

// Reflejos de estudio. Las franjas se reflejan en los biseles
// al girar el símbolo, sin mapas de entorno ni peticiones de texturas.
const vertex = `
  varying vec3 n;
  varying vec3 eye;
  varying vec3 pos;
  void main() {
    vec4 v = modelViewMatrix * vec4(position, 1.);
    n = normalize(normalMatrix * normal);
    eye = -v.xyz;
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
    float edge = pow(1. - clamp(dot(V, N), 0., 1.), 3.);
    float face = smoothstep(.08, .13, pos.z);
    float d = R.y + .42 * R.x + .16 * pos.y + .07 * pos.x;
    float strip = 2. - smoothstep(.0, .16, abs(d + .38)) - smoothstep(.0, .24, abs(d - .6));
    float shine = 1. - smoothstep(.0, .38, abs(pos.x + .5 * pos.y - sweep));
    float softbox = smoothstep(.08, .86, abs(R.y + .19 * pos.y));
    float accentLight = smoothstep(.22, .76, .38 - .3 * pos.y + .3 * R.x);
    vec3 chrome = mix(vec3(.13,.15,.20), vec3(.37,.24,.76), accentLight);
    chrome += vec3(.87,.91,1.) * (.3 * softbox + .46 * strip + .47 * edge + .5 * shine);
    chrome += vec3(.56,.84,.1) * (1. - face) * max(0., R.x) * .6;
    vec3 lime = vec3(.74, .98, .12) * (.75 + .16 * d + .14 * face) + .21 * strip + .28 * shine;
    gl_FragColor = vec4(mix(chrome, lime, accent), 1.);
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
  camera.position.z = 5.8;
  const logo = new Group();
  const sweep = { value: 0 };
  const metal = (accent: number) => new ShaderMaterial({
    vertexShader: vertex, fragmentShader: alloy, uniforms: { sweep, accent: { value: accent } },
  });
  const b = new Mesh(bevel(frame, .23), metal(0));
  const bar = new Mesh(bevel(slash, .31), metal(1));
  logo.add(b, bar);
  scene.add(logo);
  return {
    draw(t: number, x: number, y: number) {
      const settle = Math.pow(1 - t, 3);
      const wave = Math.sin(t * Math.PI);
      logo.rotation.set(.1 + settle * .14 + .32 * y, -.29 - .65 * settle + .74 * wave + .59 * x, -.09 - .21 * settle);
      bar.position.z = .54 * settle;
      sweep.value = 6 * t - 3;
      renderer.render(scene, camera);
    },
    dispose() {
      for (const mesh of [b, bar]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
    },
  };
}
