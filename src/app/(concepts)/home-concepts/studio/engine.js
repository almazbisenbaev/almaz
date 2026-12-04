import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { textureUrl } from "../_shared/noise.glsl.js";
import { BOOKS } from "./books";

/**
 * Studio: a clay diorama of a developer's corner. The page scrolls a camera
 * between stops (the whole room, the monitor, the shelf, the wall), and the
 * last section turns day into night.
 *
 * Every `[data-stop]` section holds its camera while it is pinned on screen;
 * the move to the next stop happens across the one viewport between them.
 */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

// Desktop camera stops: where it stands, what it looks at, and how far the
// picture is pushed sideways to leave room for the copy (fraction of width).
const STOPS = {
  hero: { pos: [16.5, 12.5, 17.5], target: [-0.3, 2.6, -1.2], shift: -0.2 },
  work: { pos: [2.45, 4.55, 1.55], target: [0.6, 4.05, -3.9], shift: -0.2 },
  stack: { pos: [-0.9, 6.3, 2.4], target: [-2.75, 5.95, -4.2], shift: 0.19 },
  reviews: { pos: [6.2, 4.9, 2.6], target: [3.1, 4.25, -4.0], shift: -0.2 },
  cta: { pos: [5.5, 7.5, 19], target: [-0.4, 3.1, -1.6], shift: -0.2 },
};
// On a portrait screen the copy sits below, so the picture moves up instead
// and the camera stands further back.
const MOBILE = { hero: 1.75, work: 2.2, stack: 1.9, reviews: 2.0, cta: 1.8 };


function rbox(w, h, d, r = 0.08) {
  return new RoundedBoxGeometry(w, h, d, 4, r);
}

function clay(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...extra });
}

function textTexture({ width, height, draw }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function softDot() {
  return textTexture({
    width: 64,
    height: 64,
    draw: (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    },
  });
}

const SCREEN_FRAGMENT = /* glsl */ `
  uniform sampler2D uFrom;
  uniform sampler2D uTo;
  uniform vec2 uFromSize;
  uniform vec2 uToSize;
  uniform float uMix;
  uniform float uTime;
  uniform float uGlow;
  varying vec2 vUv;
  vec2 cover(vec2 uv, vec2 img) {
    float sa = 2.84 / 1.64;
    float ia = img.x / img.y;
    vec2 s = sa > ia ? vec2(1.0, ia / sa) : vec2(sa / ia, 1.0);
    return (uv - 0.5) * s + 0.5;
  }
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    // A wipe from the top with a jittered, glowing edge, like a CRT changing channel.
    float edge = uMix * 1.2 - 0.1;
    float row = floor(vUv.y * 60.0);
    float jitter = (hash(row + floor(uTime * 20.0)) - 0.5) * 0.08 * (1.0 - abs(uMix * 2.0 - 1.0));
    float t = step(1.0 - vUv.y + jitter, edge);
    vec3 a = texture2D(uFrom, cover(vUv, uFromSize)).rgb;
    vec3 b = texture2D(uTo, cover(vUv, uToSize)).rgb;
    vec3 col = mix(a, b, t);
    float band = smoothstep(0.04, 0.0, abs((1.0 - vUv.y) - edge)) * step(0.001, uMix) * step(uMix, 0.999);
    col += band * vec3(0.6, 0.9, 1.0);
    col *= 0.94 + 0.06 * sin(vUv.y * 420.0);
    col *= 0.9 + uGlow * 0.25;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export async function createStudio({ canvas, root, projects, reducedMotion, fontFamily, onReady }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.35;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const room = new THREE.Group();
  scene.add(room);

  const add = (mesh, x, y, z, parent = room, { cast = true, receive = true } = {}) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  };

  /* ---------- lights ---------- */
  const dayHemi = new THREE.Color("#fff1e0");
  const nightHemi = new THREE.Color("#55689e");
  const hemi = new THREE.HemisphereLight("#fff1e0", "#cfeee0", 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff4e6", 2.4);
  sun.position.set(7, 15, 9);
  sun.target.position.set(0, 1, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 6;
  scene.add(sun, sun.target);

  /* ---------- the room ---------- */
  add(new THREE.Mesh(rbox(10, 0.5, 10, 0.2), clay("#efbfa3")), 0, -0.25, 0, room, { cast: false });
  add(new THREE.Mesh(rbox(10, 7, 0.4, 0.16), clay("#f8d9c4")), 0, 3.5, -4.8, room, { cast: false });
  add(new THREE.Mesh(rbox(0.4, 7, 10, 0.16), clay("#f1c8ae")), -4.8, 3.5, 0, room, { cast: false });
  add(new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.06, 72), clay("#bfe4d1")), 0.7, 0.03, -0.8, room, { cast: false });
  // Skirting along both walls.
  add(new THREE.Mesh(rbox(9.6, 0.3, 0.12, 0.04), clay("#f0c3a8")), 0.1, 0.15, -4.55);
  add(new THREE.Mesh(rbox(0.12, 0.3, 9.6, 0.04), clay("#f0c3a8")), -4.55, 0.15, 0.1);

  // Soft floating shadow under the slab.
  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ map: softDot(), color: "#b9876d", transparent: true, opacity: 0.35, depthWrite: false })
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.y = -1.6;
  scene.add(groundShadow);

  /* ---------- window with a sky that turns to night ---------- */
  const skyUniforms = { uNight: { value: 0 }, uTime: { value: 0 } };
  add(new THREE.Mesh(rbox(0.2, 2.5, 2.9, 0.06), clay("#fffaf3")), -4.52, 4.3, -1.3, room, { cast: false });
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.2),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uNight; uniform float uTime; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main(){
          vec3 dayTop = vec3(0.55, 0.80, 1.0), dayBot = vec3(1.0, 0.86, 0.72);
          vec3 nightTop = vec3(0.03, 0.06, 0.16), nightBot = vec3(0.12, 0.16, 0.32);
          vec3 col = mix(mix(dayBot, dayTop, vUv.y), mix(nightBot, nightTop, vUv.y), uNight);
          vec2 sunPos = mix(vec2(0.68, 0.62), vec2(0.3, 0.72), uNight);
          float d = distance(vUv * vec2(1.2, 1.0), sunPos * vec2(1.2, 1.0));
          vec3 disc = mix(vec3(1.0, 0.92, 0.6), vec3(0.95, 0.95, 1.0), uNight);
          col = mix(col, disc, smoothstep(0.13, 0.11, d));
          col += disc * smoothstep(0.4, 0.0, d) * 0.25;
          vec2 g = floor(vUv * 70.0);
          float star = step(0.985, hash(g)) * uNight * (0.6 + 0.4 * sin(uTime * 2.0 + hash(g) * 30.0));
          col += star;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    })
  );
  glass.rotation.y = Math.PI / 2;
  add(glass, -4.41, 4.3, -1.3, room, { cast: false, receive: false });
  add(new THREE.Mesh(rbox(0.08, 2.2, 0.08, 0.03), clay("#fffaf3")), -4.38, 4.3, -1.3);
  add(new THREE.Mesh(rbox(0.08, 0.08, 2.6, 0.03), clay("#fffaf3")), -4.38, 4.3, -1.3);
  add(new THREE.Mesh(rbox(0.5, 0.12, 3.1, 0.05), clay("#fffaf3")), -4.4, 3.0, -1.3);

  /* ---------- desk ---------- */
  add(new THREE.Mesh(rbox(5.2, 0.22, 2.2, 0.08), clay("#fffaf3")), 0.6, 2.6, -3.3);
  [[-1.8, -4.2], [3.0, -4.2], [-1.8, -2.4], [3.0, -2.4]].forEach(([x, z]) => {
    add(new THREE.Mesh(rbox(0.18, 2.5, 0.18, 0.06), clay("#f2b496")), x, 1.25, z);
  });
  add(new THREE.Mesh(rbox(1.3, 1.1, 1.8, 0.08), clay("#ffd9a8")), 2.25, 1.75, -3.3);
  add(new THREE.Mesh(rbox(0.5, 0.06, 0.06, 0.03), clay("#f2b496")), 2.25, 1.95, -2.38);

  /* ---------- monitor ---------- */
  add(new THREE.Mesh(rbox(3.0, 1.8, 0.14, 0.07), clay("#2b2b31", { roughness: 0.5 })), 0.6, 4.05, -3.95);
  add(new THREE.Mesh(rbox(0.22, 0.95, 0.12, 0.05), clay("#3a3a42")), 0.6, 3.15, -4.06);
  add(new THREE.Mesh(rbox(0.95, 0.06, 0.55, 0.03), clay("#3a3a42")), 0.6, 2.74, -3.95);

  const blank = new THREE.DataTexture(new Uint8Array([24, 24, 30, 255]), 1, 1);
  blank.needsUpdate = true;
  const screenUniforms = {
    uFrom: { value: blank },
    uTo: { value: blank },
    uFromSize: { value: new THREE.Vector2(16, 9) },
    uToSize: { value: new THREE.Vector2(16, 9) },
    uMix: { value: 1 },
    uTime: { value: 0 },
    uGlow: { value: 0 },
  };
  const screen = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2.84, 1.64),
      new THREE.ShaderMaterial({
        uniforms: screenUniforms,
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: SCREEN_FRAGMENT,
        toneMapped: false,
      })
    ),
    0.6, 4.05, -3.875, room, { cast: false, receive: false }
  );
  const screenGlow = new THREE.PointLight("#9fd3ff", 0, 6, 1.6);
  screenGlow.position.set(0.6, 4.0, -3.2);
  scene.add(screenGlow);

  /* ---------- keyboard, mouse, mug ---------- */
  add(new THREE.Mesh(rbox(2.1, 0.1, 0.72, 0.04), clay("#efe9e1")), 0.5, 2.77, -2.75);
  const keyGeometry = rbox(0.13, 0.07, 0.13, 0.025);
  const keys = new THREE.InstancedMesh(keyGeometry, clay("#ffffff"), 48);
  const keyMatrix = new THREE.Matrix4();
  const accent = new THREE.Color("#ff9b85");
  const mint = new THREE.Color("#9fd8c3");
  const white = new THREE.Color("#fdfbf7");
  let k = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      keyMatrix.makeTranslation(0.5 - 5.5 * 0.158 + col * 0.158, 2.86, -2.75 - 1.5 * 0.155 + row * 0.155);
      keys.setMatrixAt(k, keyMatrix);
      const isAccent = (row === 0 && col === 0) || (row === 2 && col === 11);
      keys.setColorAt(k, isAccent ? accent : row === 3 && col > 3 && col < 8 ? mint : white);
      k++;
    }
  }
  keys.castShadow = true;
  keys.receiveShadow = true;
  room.add(keys);
  const mouse = add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), clay("#fdfbf7")), 2.25, 2.78, -2.7);
  mouse.scale.set(1, 0.5, 1.4);
  add(new THREE.Mesh(rbox(0.9, 0.02, 0.8, 0.01), clay("#ffcfbf")), 2.25, 2.72, -2.7, room, { cast: false });

  add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.23, 0.5, 32), clay("#ff8a6b")), -1.25, 2.96, -2.7);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 12, 24), clay("#ff8a6b")), -0.98, 2.98, -2.7);
  const coffee = add(new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), clay("#6b3e26", { roughness: 0.3 })), -1.25, 3.18, -2.7, room, { cast: false });
  coffee.rotation.x = -Math.PI / 2;
  const steamTexture = softDot();
  const steam = [0, 1, 2, 3].map((i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTexture, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.offset = i / 4;
    scene.add(s);
    return s;
  });

  /* ---------- lamp ---------- */
  const lamp = new THREE.Group();
  // Turned to lean over the mug, clear of the monitor in the close-up.
  lamp.position.set(-1.85, 2.71, -4.05);
  lamp.rotation.y = -1.2;
  lamp.scale.setScalar(0.85);
  room.add(lamp);
  const lampColor = clay("#ffd166");
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 32), lampColor), 0, 0.04, 0, lamp);
  const arm1 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 12), lampColor), 0.2, 0.62, 0, lamp);
  arm1.rotation.z = -0.32;
  const arm2 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 12), lampColor), 0.78, 1.28, 0.12, lamp);
  arm2.rotation.z = -1.25;
  arm2.rotation.y = -0.3;
  const head = add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 32, 1, true), clay("#ffd166", { side: THREE.DoubleSide })), 1.25, 1.18, 0.3, lamp);
  head.rotation.z = 0.55;
  const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ color: "#fff3c4", emissive: "#ffcf70", emissiveIntensity: 0 })), 1.2, 1.06, 0.3, lamp, { cast: false });
  const lampLight = new THREE.SpotLight("#ffc36b", 0, 9, 0.9, 0.6, 1.3);
  room.updateMatrixWorld(true);
  bulb.getWorldPosition(lampLight.position);
  lampLight.target.position.set(-1.2, 2.7, -2.6);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  scene.add(lampLight, lampLight.target);
  const roomGlow = new THREE.PointLight("#ffb46b", 0, 14, 1.2);
  roomGlow.position.set(0, 4.5, -1);
  scene.add(roomGlow);

  /* ---------- plant ---------- */
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.0, 32), clay("#e2775a")), -3.7, 0.5, -3.6);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 32), clay("#7a4a33")), -3.7, 0.98, -3.6, room, { cast: false });
  const leaves = [];
  for (let i = 0; i < 11; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(-3.7, 1.0, -3.6);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), clay(i % 2 ? "#6fbf8f" : "#8fd3a8"));
    leaf.scale.set(0.34, 1.0, 0.12);
    leaf.position.y = 0.85 + (i % 3) * 0.12;
    leaf.castShadow = true;
    pivot.add(leaf);
    pivot.rotation.y = (i / 11) * Math.PI * 2;
    pivot.rotation.z = 0.35 + (i % 4) * 0.12;
    pivot.userData.base = pivot.rotation.z;
    room.add(pivot);
    leaves.push(pivot);
  }

  /* ---------- shelf and books ---------- */
  add(new THREE.Mesh(rbox(3.4, 0.14, 0.9, 0.05), clay("#f2b496")), -2.75, 5.5, -4.15);
  [-4.1, -1.4].forEach((x) => add(new THREE.Mesh(rbox(0.1, 0.35, 0.6, 0.03), clay("#f2b496")), x, 5.3, -4.3));
  const books = [];
  let bx = -4.22;
  BOOKS.forEach((book, i) => {
    const w = 0.26 + (i % 3) * 0.04;
    const spine = textTexture({
      width: 96,
      height: 384,
      draw: (ctx, W, H) => {
        ctx.fillStyle = book.color;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(0, 26, W, 6);
        ctx.fillRect(0, H - 32, W, 6);
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = book.ink || "#ffffff";
        ctx.font = `700 ${book.name.length > 9 ? 34 : 40}px ${fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(book.name, 0, 2);
        ctx.restore();
      },
    });
    const side = clay(book.color);
    const pages = clay("#fff8ec");
    const mesh = new THREE.Mesh(rbox(w, book.h, 0.68, 0.025), [side, side, pages, side, new THREE.MeshStandardMaterial({ map: spine, roughness: 0.7 }), side]);
    mesh.position.set(bx + w / 2, 5.57 + book.h / 2, -4.15);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.baseZ = -4.15;
    room.add(mesh);
    books.push(mesh);
    bx += w + 0.025;
  });
  // A paperback lying flat at the end of the row.
  add(new THREE.Mesh(rbox(0.75, 0.16, 0.6, 0.03), clay("#ffd166")), -1.85, 5.65, -4.1);
  add(new THREE.Mesh(rbox(0.6, 0.12, 0.5, 0.03), clay("#ff9b85")), -1.85, 5.79, -4.1);

  /* ---------- trophy star on the desk ---------- */
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.32 : 0.14;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const trophy = new THREE.Group();
  trophy.position.set(2.75, 2.71, -3.75);
  room.add(trophy);
  const gold = new THREE.MeshStandardMaterial({ color: "#ffc857", roughness: 0.28, metalness: 0.55 });
  const star = add(
    new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), gold),
    0, 0.78, -0.05, trophy
  );
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.36, 12), gold), 0, 0.32, 0, trophy);
  const plaque = textTexture({
    width: 256,
    height: 128,
    draw: (ctx, W, H) => {
      ctx.fillStyle = "#2b2b31";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffc857";
      ctx.font = `800 64px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("5.0", W / 2, H / 2 + 4);
    },
  });
  add(new THREE.Mesh(rbox(0.52, 0.24, 0.32, 0.04), [clay("#2b2b31"), clay("#2b2b31"), clay("#2b2b31"), clay("#2b2b31"), new THREE.MeshStandardMaterial({ map: plaque, roughness: 0.6 }), clay("#2b2b31")]), 0, 0.12, 0, trophy);

  /* ---------- framed photo ---------- */
  add(new THREE.Mesh(rbox(1.75, 1.75, 0.1, 0.05), clay("#fffaf3")), 3.5, 5.05, -4.55);
  const photoMaterial = new THREE.MeshStandardMaterial({ color: "#d9c7bb", roughness: 0.6 });
  add(new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), photoMaterial), 3.5, 5.05, -4.49, room, { cast: false });

  /* ---------- neon "available" sign ---------- */
  const neonTexture = textTexture({
    width: 1024,
    height: 256,
    draw: (ctx, W, H) => {
      ctx.clearRect(0, 0, W, H);
      ctx.font = `600 150px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "#5dffb0";
      ctx.shadowBlur = 28;
      ctx.fillStyle = "#e8fff4";
      ctx.fillText("available", W / 2 + 40, H / 2);
      ctx.beginPath();
      ctx.arc(110, H / 2 + 6, 34, 0, Math.PI * 2);
      ctx.fill();
    },
  });
  const neon = add(
    new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.575), new THREE.MeshBasicMaterial({ map: neonTexture, transparent: true, toneMapped: false, color: new THREE.Color(0.75, 0.9, 0.82) })),
    0.6, 5.78, -4.57, room, { cast: false, receive: false }
  );
  const neonLight = new THREE.PointLight("#5dffb0", 0, 4, 1.5);
  neonLight.position.set(0.6, 5.7, -4.0);
  scene.add(neonLight);

  /* ---------- chair ---------- */
  const chair = new THREE.Group();
  chair.position.set(0.7, 0, -0.9);
  chair.rotation.y = 0.25;
  room.add(chair);
  const chairColor = clay("#a8d8ea");
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.22, 36), chairColor), 0, 1.6, 0, chair);
  const back = add(new THREE.Mesh(rbox(1.35, 1.35, 0.2, 0.14), chairColor), 0, 2.55, 0.72, chair);
  back.rotation.x = -0.12;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 12), clay("#8a8f99")), 0, 0.95, 0, chair);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = add(new THREE.Mesh(rbox(0.8, 0.1, 0.14, 0.04), clay("#8a8f99")), Math.cos(a) * 0.38, 0.3, Math.sin(a) * 0.38, chair);
    spoke.rotation.y = -a;
    add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), clay("#555a63")), Math.cos(a) * 0.76, 0.12, Math.sin(a) * 0.76, chair);
  }

  /* ---------- dust in the light ---------- */
  const dustCount = 140;
  const dustGeometry = new THREE.BufferGeometry();
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions.set([(Math.random() - 0.5) * 8, Math.random() * 6.5, (Math.random() - 0.5) * 8], i * 3);
  }
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({ size: 0.06, map: softDot(), transparent: true, depthWrite: false, opacity: 0.7, color: "#fff7e8" })
  );
  room.add(dust);

  /* ---------- textures ---------- */
  const loader = new THREE.TextureLoader();
  const load = (url) =>
    new Promise((resolve) => {
      loader.load(url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        resolve(t);
      }, undefined, () => resolve(null));
    });
  const projectTextures = new Array(projects.length).fill(null);
  // After hours the monitor stops showing past work and waits for the next one.
  const nextTexture = textTexture({
    width: 1136,
    height: 656,
    draw: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#ff7a59");
      g.addColorStop(1, "#ffb36b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(0, 0, W, 54);
      ctx.fillStyle = "#ff7a59";
      [34, 62, 90].forEach((x) => { ctx.beginPath(); ctx.arc(x, 27, 9, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = "#7a3a2a";
      ctx.font = `600 24px ${fontFamily}`;
      ctx.fillText("your-next-website.com", 130, 35);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 104px ${fontFamily}`;
      ctx.fillText("Your website", 70, 300);
      ctx.fillText("goes here.", 70, 410);
      ctx.fillRect(600, 330, 14, 90);
      ctx.font = `600 34px ${fontFamily}`;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillText("Tell me what you need →", 74, 520);
    },
  });
  load(textureUrl("/me.jpg", 640)).then((t) => {
    if (!t) return;
    photoMaterial.map = t;
    photoMaterial.color.set("#ffffff");
    photoMaterial.needsUpdate = true;
  });
  // Nothing waits on the screenshots: the render loop swaps each in once it lands.
  projects.forEach((p, i) => load(textureUrl(p.image, 1080)).then((t) => (projectTextures[i] = t)));

  /* ---------- timeline ---------- */
  let frames = []; // [{ y, stop }]
  const sections = {};
  let mobile = false;
  const vec = (a) => new THREE.Vector3(...a);

  const stopFor = (name) => {
    const s = STOPS[name];
    const target = vec(s.target);
    let pos = vec(s.pos);
    if (mobile) pos = target.clone().add(pos.clone().sub(target).multiplyScalar(MOBILE[name]));
    return { pos, target, shift: mobile ? 0 : s.shift };
  };

  const measure = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    mobile = camera.aspect < 0.85;
    camera.updateProjectionMatrix();

    frames = [];
    root.querySelectorAll("[data-stop]").forEach((el) => {
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const name = el.dataset.stop;
      sections[name] = { el, top, height: rect.height };
      const stop = stopFor(name);
      const holdStart = name === "hero" ? 0 : top;
      const holdEnd = Math.max(holdStart, top + rect.height - h);
      frames.push({ y: holdStart, stop }, { y: holdEnd, stop });
    });
    frames.sort((a, b) => a.y - b.y);
  };

  const pose = (y) => {
    if (!frames.length) return stopFor("hero");
    if (y <= frames[0].y) return frames[0].stop;
    for (let i = 0; i < frames.length - 1; i++) {
      const a = frames[i];
      const b = frames[i + 1];
      if (y <= b.y) {
        const t = smooth(clamp((y - a.y) / Math.max(1, b.y - a.y)));
        return {
          pos: a.stop.pos.clone().lerp(b.stop.pos, t),
          target: a.stop.target.clone().lerp(b.stop.target, t),
          shift: mix(a.stop.shift, b.stop.shift, t),
        };
      }
    }
    return frames[frames.length - 1].stop;
  };

  /** 0..1 progress through a section's pinned hold. */
  const holdProgress = (name, y) => {
    const s = sections[name];
    if (!s) return 0;
    return clamp((y - s.top) / Math.max(1, s.height - window.innerHeight));
  };

  /* ---------- pointer ---------- */
  const pointer = new THREE.Vector2(0, 0);
  const pointerSmooth = new THREE.Vector2(0, 0);
  const ndc = new THREE.Vector2(9, 9);
  const raycaster = new THREE.Raycaster();
  let overScreen = false;
  const onPointerMove = (e) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ndc.copy(pointer);
  };
  const onClick = (e) => {
    if (!overScreen || e.target.closest("a, button")) return;
    const project = projects[activeProject];
    if (project.isExternal) window.open(project.url, "_blank", "noopener");
    else window.location.href = project.url;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("click", onClick);

  /* ---------- loop ---------- */
  const timer = new THREE.Timer();
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  let shift = 0;
  let activeProject = 0;
  let activeBook = -1;
  let activeQuote = -1;
  let night = 0;
  let frame = 0;
  let running = true;
  let first_ = true;
  let shownProject = null;
  let transition = 1;
  const projectItems = [...root.querySelectorAll("[data-project]")];
  const bookItems = [...root.querySelectorAll("[data-book]")];
  const quoteItems = [...root.querySelectorAll("[data-quote]")];
  const quoteDots = [...root.querySelectorAll("[data-quote-dot]")];

  const setActive = (items, index) => items.forEach((el, i) => el.toggleAttribute("data-active", i === index));

  const render = () => {
    if (!running) return;
    frame = requestAnimationFrame(render);
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const time = timer.getElapsed();
    const y = window.scrollY;

    // Camera.
    const p = pose(y);
    const ease = first_ || reducedMotion ? 1 : 1 - Math.pow(0.002, dt);
    first_ = false;
    camPos.lerp(p.pos, ease);
    camTarget.lerp(p.target, ease);
    shift += (p.shift - shift) * ease;
    pointerSmooth.lerp(pointer, 0.05);
    const sway = reducedMotion ? 0 : 1;
    const offset = camPos.clone().sub(camTarget);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), (Math.sin(time * 0.25) * 0.03 + pointerSmooth.x * 0.05) * sway);
    camera.position.copy(camTarget).add(offset);
    camera.position.y += pointerSmooth.y * 0.25 * sway;
    camera.lookAt(camTarget);
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Negative shift pushes the picture right, positive pushes it left.
    camera.setViewOffset(w, h, shift * w, mobile ? h * 0.2 : 0, w, h);

    // Monitor: which project is on screen.
    const workT = holdProgress("work", y);
    const nextProject = Math.min(projects.length - 1, Math.floor(workT * projects.length));
    if (nextProject !== activeProject) {
      activeProject = nextProject;
      setActive(projectItems, activeProject);
    }
    const wanted = night > 0.55 ? -1 : activeProject;
    const wantedTexture = wanted === -1 ? nextTexture : projectTextures[wanted];
    if (wanted !== shownProject && wantedTexture && transition >= 1) {
      screenUniforms.uFrom.value = screenUniforms.uTo.value;
      screenUniforms.uFromSize.value.copy(screenUniforms.uToSize.value);
      screenUniforms.uTo.value = wantedTexture;
      screenUniforms.uToSize.value.set(wantedTexture.image.width, wantedTexture.image.height);
      transition = 0;
      shownProject = wanted;
    }
    transition = Math.min(1, transition + dt * (reducedMotion ? 10 : 2.2));
    screenUniforms.uMix.value = transition;
    screenUniforms.uTime.value = time;

    // Shelf: the current book slides out.
    const stackT = holdProgress("stack", y);
    const inStack = sections.stack && y > sections.stack.top - h * 0.5 && y < sections.stack.top + sections.stack.height - h * 0.4;
    const nextBook = inStack ? Math.min(books.length - 1, Math.floor(stackT * books.length)) : -1;
    if (nextBook !== activeBook) {
      activeBook = nextBook;
      setActive(bookItems, activeBook);
    }
    books.forEach((book, i) => {
      const out = i === activeBook ? 0.32 : 0;
      book.position.z += (book.userData.baseZ + out - book.position.z) * 0.12;
      book.rotation.x += ((i === activeBook ? -0.08 : 0) - book.rotation.x) * 0.12;
    });

    // Wall: which review is up.
    const reviewT = holdProgress("reviews", y);
    const nextQuote = Math.min(quoteItems.length - 1, Math.floor(reviewT * quoteItems.length));
    if (nextQuote !== activeQuote) {
      activeQuote = nextQuote;
      setActive(quoteItems, activeQuote);
      setActive(quoteDots, activeQuote);
    }
    star.rotation.y = time * 0.8;

    // Day to night across the final section.
    const cta = sections.cta;
    const targetNight = cta ? smooth(clamp((y - (cta.top - h)) / h)) : 0;
    night += (targetNight - night) * (reducedMotion ? 1 : 0.08);
    root.style.setProperty("--night", night.toFixed(3));
    skyUniforms.uNight.value = night;
    skyUniforms.uTime.value = time;
    scene.environmentIntensity = mix(0.35, 0.03, night);
    hemi.intensity = mix(1.25, 0.32, night);
    hemi.color.lerpColors(dayHemi, nightHemi, night);
    sun.intensity = mix(2.4, 0.0, night);
    lampLight.intensity = mix(0, 42, night);
    roomGlow.intensity = mix(0, 3.2, night);
    bulb.material.emissiveIntensity = mix(0, 3.2, night);
    screenGlow.intensity = mix(0.4, 7, night);
    screenUniforms.uGlow.value = night;
    neonLight.intensity = mix(0.3, 4, night);
    neon.material.color.setScalar(mix(0.75, 1.8, night));
    neon.material.color.g = mix(0.9, 2.2, night);
    renderer.toneMappingExposure = mix(1.05, 1.0, night);
    groundShadow.material.opacity = mix(0.35, 0.12, night);

    // Life: leaves sway, steam rises, the room bobs.
    if (!reducedMotion) {
      leaves.forEach((leaf, i) => {
        leaf.rotation.z = leaf.userData.base + Math.sin(time * 1.2 + i) * 0.04;
      });
      room.position.y = Math.sin(time * 0.6) * 0.08;
      dust.rotation.y = time * 0.02;
    }
    steam.forEach((s) => {
      const t = (time * 0.35 + s.userData.offset) % 1;
      s.position.set(-1.25 + Math.sin(t * 6 + s.userData.offset * 9) * 0.08, 3.25 + t * 1.0 + room.position.y, -2.7);
      s.scale.setScalar(0.18 + t * 0.35);
      s.material.opacity = Math.sin(t * Math.PI) * 0.45;
    });

    // Monitor hover.
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(screen).length > 0 && workT > 0 && workT < 1;
    if (hit !== overScreen) {
      overScreen = hit;
      root.classList.toggle("is-pointing", hit);
    }

    renderer.render(scene, camera);
  };

  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      timer.reset();
      render();
    }
  };

  const resizeObserver = new ResizeObserver(() => measure());
  resizeObserver.observe(document.body);
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", onVisibility);
  measure();
  const start = pose(window.scrollY);
  camPos.copy(start.pos);
  camTarget.copy(start.target);
  shift = start.shift;
  setActive(projectItems, 0);
  render();
  onReady?.();

  return {
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onVisibility);
      scene.traverse((o) => {
        o.geometry?.dispose();
        const materials = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        materials.forEach((m) => {
          m.map?.dispose();
          m.dispose();
        });
      });
      projectTextures.forEach((t) => t?.dispose());
      envTarget.dispose();
      renderer.dispose();
    },
  };
}
