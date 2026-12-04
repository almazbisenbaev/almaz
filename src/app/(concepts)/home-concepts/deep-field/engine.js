import * as THREE from "three";
import { SIMPLEX_3D, textureUrl } from "../_shared/noise.glsl.js";

/**
 * Deep Field: one fixed WebGL canvas behind the page. Scroll position drives a
 * camera down a corridor of project screens, out into open space for the
 * reviews, and through a portal for the closing call to action.
 *
 * The page's sections are the timeline. Every element with `data-k` is a
 * keyframe: when that element is centred in the viewport, the camera sits at
 * the depth this file assigns to it. Between keyframes the depth is linear,
 * so scroll speed and flight speed always agree.
 */

const SPACING = 11; // world units between project screens
const FIRST_Z = -16; // depth of the first screen
const VIEW = 6.2; // camera distance from a screen while it is in focus
const STAR_COUNT = 5200;
const STREAK_COUNT = 900;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

function radialTexture(inner, outer) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A coloured studio for the chrome to reflect: softboxes on a dark dome. */
function buildEnvironment(renderer) {
  const scene = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        void main(){
          float y = vDir.y;
          vec3 top = vec3(0.02, 0.03, 0.08);
          vec3 mid = vec3(0.10, 0.04, 0.06);
          vec3 bot = vec3(0.0, 0.0, 0.01);
          vec3 c = mix(bot, mid, smoothstep(-0.6, 0.0, y));
          c = mix(c, top, smoothstep(0.0, 0.8, y));
          c += vec3(1.2, 0.5, 0.2) * pow(1.0 - abs(y), 18.0) * 0.6;
          gl_FragColor = vec4(c, 1.0);
        }`,
    })
  );
  scene.add(dome);

  const panel = (color, intensity, w, h, position) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel("#ff2a4d", 6, 14, 30, [-18, 2, 6]); // crimson softbox, left
  panel("#ffffff", 5, 30, 3, [0, 20, 4]); // white strip, overhead
  panel("#ff8a2a", 4, 10, 10, [16, -8, 10]); // amber, low right
  panel("#38b6ff", 3, 18, 8, [10, 6, -18]); // cool blue, behind
  panel("#ffffff", 2.5, 4, 22, [20, 4, -2]); // rim strip, right

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  scene.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return target;
}

function buildBlobMaterial(envMap, uniforms) {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 1,
    roughness: 0.08,
    envMap,
    envMapIntensity: 1.25,
    iridescence: 0.9,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [180, 820],
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uAmp = uniforms.uAmp;
    shader.uniforms.uFreq = uniforms.uFreq;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime; uniform float uAmp; uniform float uFreq;
        ${SIMPLEX_3D}
        vec3 dfDisplace(vec3 p) {
          vec3 n = normalize(p);
          float d = snoise(n * uFreq + vec3(uTime * 0.22, uTime * 0.16, -uTime * 0.19));
          d += 0.3 * snoise(n * uFreq * 2.1 - vec3(uTime * 0.31));
          return p + n * d * uAmp;
        }`
      )
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 dfP = dfDisplace(position);
        vec3 dfN = normalize(position);
        vec3 dfT = normalize(abs(dfN.y) > 0.98 ? cross(dfN, vec3(1.0, 0.0, 0.0)) : cross(dfN, vec3(0.0, 1.0, 0.0)));
        vec3 dfB = normalize(cross(dfN, dfT));
        vec3 dfP1 = dfDisplace(position + dfT * 0.012);
        vec3 dfP2 = dfDisplace(position + dfB * 0.012);
        vec3 objectNormal = normalize(cross(dfP1 - dfP, dfP2 - dfP));
        if (dot(objectNormal, dfN) < 0.0) objectNormal = -objectNormal;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 transformed = dfP;
        #ifdef USE_ALPHAHASH
          vPosition = vec3(position);
        #endif`
      );
  };
  return material;
}

const SCREEN_VERTEX = /* glsl */ `
  uniform float uBend;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z -= sin(uv.x * 3.14159) * uBend;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const SCREEN_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uReady;
  uniform float uShift;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uSize;
  uniform vec2 uImage;
  varying vec2 vUv;

  float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    // Cover-fit the image to the screen's aspect, then zoom slightly on hover.
    float sa = uSize.x / uSize.y;
    float ia = uImage.x / uImage.y;
    vec2 scale = sa > ia ? vec2(1.0, ia / sa) : vec2(sa / ia, 1.0);
    vec2 uv = (vUv - 0.5) * scale * (1.0 - 0.05 * uHover) + 0.5;

    vec3 col;
    col.r = texture2D(uMap, uv + vec2(uShift, 0.0)).r;
    col.g = texture2D(uMap, uv).g;
    col.b = texture2D(uMap, uv - vec2(uShift, 0.0)).b;

    // Before the texture arrives, show a dim scanline placeholder, never black.
    float scan = 0.06 + 0.04 * sin(vUv.y * 180.0 - uTime * 4.0);
    col = mix(vec3(scan * 0.6, scan * 0.7, scan), col, uReady);

    vec2 p = (vUv - 0.5) * uSize;
    float d = sdRound(p, uSize * 0.5, 0.09);
    float alpha = 1.0 - smoothstep(-0.008, 0.0, d);
    float rim = smoothstep(-0.05, 0.0, d) * alpha;
    col += rim * vec3(1.0, 0.25, 0.32) * (0.35 + 0.9 * uHover);

    gl_FragColor = vec4(col, alpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

export function createDeepField({ canvas, root, projects, reducedMotion, onHover }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
  camera.position.set(0, 0, 7);

  const envTarget = buildEnvironment(renderer);
  const blobUniforms = { uTime: { value: 0 }, uAmp: { value: 0.26 }, uFreq: { value: 0.95 } };
  const blobMaterial = buildBlobMaterial(envTarget.texture, blobUniforms);
  const blobGeometry = new THREE.IcosahedronGeometry(1.5, 72);
  const blob = new THREE.Mesh(blobGeometry, blobMaterial);
  const blobBase = new THREE.Vector3(1.75, 0, 0);
  scene.add(blob);

  const lastZ = FIRST_Z - (projects.length - 1) * SPACING;
  const portalZ = lastZ - 46;

  // The same chrome, waiting on the far side of the portal.
  const blobEnd = new THREE.Mesh(blobGeometry, blobMaterial);
  blobEnd.position.set(2.4, 0, portalZ - 13);
  blobEnd.scale.setScalar(1.15);
  scene.add(blobEnd);

  /* ---------- starfield ---------- */
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = new Float32Array(STAR_COUNT * 3);
  const starSeeds = new Float32Array(STAR_COUNT);
  const starSizes = new Float32Array(STAR_COUNT);
  const starColors = new Float32Array(STAR_COUNT * 3);
  const palette = [new THREE.Color("#ffffff"), new THREE.Color("#ffd2b0"), new THREE.Color("#a9cbff"), new THREE.Color("#ff6b81")];
  for (let i = 0; i < STAR_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 3.2 + Math.pow(Math.random(), 0.7) * 46;
    starPositions[i * 3] = Math.cos(angle) * radius;
    starPositions[i * 3 + 1] = Math.sin(angle) * radius * 0.75;
    starPositions[i * 3 + 2] = 14 - Math.random() * (Math.abs(portalZ) + 60);
    starSeeds[i] = Math.random();
    starSizes[i] = 0.6 + Math.pow(Math.random(), 3) * 2.6;
    const c = palette[Math.random() < 0.82 ? 0 : 1 + Math.floor(Math.random() * 3)];
    starColors.set([c.r, c.g, c.b], i * 3);
  }
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute("aSeed", new THREE.BufferAttribute(starSeeds, 1));
  starGeometry.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
  starGeometry.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  const starMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uPixelRatio;
      varying float vAlpha; varying vec3 vColor;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed * 2.4) + aSeed * 60.0);
        gl_PointSize = min(aSize * uPixelRatio * (38.0 / -mv.z), 9.0 * uPixelRatio);
        vAlpha = twinkle * smoothstep(110.0, 35.0, -mv.z) * smoothstep(0.2, 2.5, -mv.z);
        vColor = color;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha; varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor, a * a * vAlpha);
      }`,
  });
  scene.add(new THREE.Points(starGeometry, starMaterial));

  /* ---------- warp streaks: lines that lengthen with flight speed ---------- */
  const streakGeometry = new THREE.BufferGeometry();
  const streakPositions = new Float32Array(STREAK_COUNT * 6);
  const streakEnds = new Float32Array(STREAK_COUNT * 2);
  for (let i = 0; i < STREAK_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 4 + Math.random() * 22;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius * 0.8;
    const z = 10 - Math.random() * (Math.abs(portalZ) + 40);
    streakPositions.set([x, y, z, x, y, z], i * 6);
    streakEnds[i * 2 + 1] = 1;
  }
  streakGeometry.setAttribute("position", new THREE.BufferAttribute(streakPositions, 3));
  streakGeometry.setAttribute("aEnd", new THREE.BufferAttribute(streakEnds, 1));
  const streakMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uStretch: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aEnd; uniform float uStretch; varying float vEnd; varying float vDepth;
      void main() {
        vec3 p = position;
        p.z += aEnd * uStretch;
        vEnd = aEnd;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uStretch; varying float vEnd; varying float vDepth;
      void main() {
        float a = clamp(abs(uStretch) * 0.12, 0.0, 0.7) * (1.0 - vEnd * 0.9) * smoothstep(70.0, 10.0, vDepth);
        gl_FragColor = vec4(vec3(0.75, 0.82, 1.0), a);
      }`,
  });
  scene.add(new THREE.LineSegments(streakGeometry, streakMaterial));

  /* ---------- corridor rings ---------- */
  const ringGroup = new THREE.Group();
  const ringMaterial = new THREE.MeshBasicMaterial({ color: "#5d7cff", transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ringGeometry = new THREE.RingGeometry(7.2, 7.24, 128, 1, 0, Math.PI * 1.7);
  for (let z = FIRST_Z + SPACING / 2; z > lastZ - SPACING; z -= SPACING / 2) {
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.z = z;
    ring.rotation.z = Math.random() * Math.PI * 2;
    ring.userData.spin = (Math.random() - 0.5) * 0.12;
    ringGroup.add(ring);
  }
  scene.add(ringGroup);

  /* ---------- project screens ---------- */
  const loader = new THREE.TextureLoader();
  const glowTexture = radialTexture("rgba(255,60,90,0.55)", "rgba(255,60,90,0)");
  const screens = projects.map((project, index) => {
    const side = index % 2 === 0 ? 1 : -1;
    const width = 3.9;
    const height = width / (16 / 10);
    const uniforms = {
      uMap: { value: null },
      uReady: { value: 0 },
      uShift: { value: 0 },
      uOpacity: { value: 0 },
      uHover: { value: 0 },
      uTime: { value: 0 },
      uBend: { value: 0 },
      uSize: { value: new THREE.Vector2(width, height) },
      uImage: { value: new THREE.Vector2(project.width || 16, project.height || 9) },
    };
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height, 24, 1),
      new THREE.ShaderMaterial({ uniforms, vertexShader: SCREEN_VERTEX, fragmentShader: SCREEN_FRAGMENT, transparent: true, depthWrite: false })
    );
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.set(width * 1.9, height * 2.2, 1);
    glow.position.z = -0.25;
    const holder = new THREE.Group();
    holder.add(glow, mesh);
    holder.position.z = FIRST_Z - index * SPACING;
    holder.userData = { side, index, project, uniforms, glow, mesh, hover: 0 };
    mesh.userData.holder = holder;
    scene.add(holder);

    loader.load(textureUrl(project.image, 1200), (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      uniforms.uMap.value = texture;
      uniforms.uImage.value.set(texture.image.width, texture.image.height);
      uniforms.uReady.value = 1;
    });
    return holder;
  });

  /* ---------- portal ---------- */
  const portal = new THREE.Group();
  portal.position.z = portalZ;
  const portalRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.05, 24, 220),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2d55").multiplyScalar(2.2), toneMapped: false, transparent: true })
  );
  const portalHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture("rgba(255,45,85,0.9)", "rgba(255,45,85,0)"), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
  portalHalo.scale.set(15, 15, 1);
  const gateUniforms = { uTime: { value: 0 }, uOpen: { value: 0 }, uFade: { value: 0 } };
  const gate = new THREE.Mesh(
    new THREE.CircleGeometry(3.38, 128),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: gateUniforms,
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform float uOpen; uniform float uFade; varying vec2 vUv;
        ${SIMPLEX_3D}
        void main() {
          vec2 p = vUv - 0.5;
          float r = length(p) * 2.0;
          float a = atan(p.y, p.x);
          float tw = a + r * 5.5 - uTime * 0.7;
          float swirl = snoise(vec3(cos(tw) * 2.2, sin(tw) * 2.2, r * 3.5 - uTime * 0.4));
          swirl += 0.5 * snoise(vec3(cos(tw * 2.0) * 4.0, sin(tw * 2.0) * 4.0, r * 7.0 - uTime * 0.6));
          vec3 deep = vec3(0.35, 0.02, 0.08);
          vec3 hot = vec3(1.0, 0.35, 0.18);
          vec3 col = mix(deep, hot, smoothstep(-0.2, 0.9, swirl) * (1.0 - r * 0.6));
          col += vec3(1.0, 0.85, 0.7) * pow(1.0 - r, 6.0) * 0.8;
          float alpha = smoothstep(1.0, 0.9, r) * (0.55 + 0.35 * uOpen) * uFade;
          gl_FragColor = vec4(col, alpha);
        }`,
    })
  );
  portal.add(portalHalo, gate, portalRing);
  scene.add(portal);

  /* ---------- timeline ---------- */
  let keys = []; // [{ y, z }]
  let focusAnchors = []; // per screen: { el, y }
  let quoteAnchors = [];
  let maxScroll = 1;
  let mobile = false;

  const anchorY = (el) => {
    const rect = el.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    return clamp(top + rect.height / 2 - window.innerHeight / 2, 0, maxScroll);
  };

  const measure = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    mobile = camera.aspect < 0.85;
    camera.fov = mobile ? 62 : 45;
    camera.updateProjectionMatrix();
    maxScroll = Math.max(1, document.documentElement.scrollHeight - h);

    blobBase.set(mobile ? 0.15 : 1.75, mobile ? 2.35 : 0, 0);
    blob.scale.setScalar(mobile ? 0.66 : 1);
    blobEnd.position.x = mobile ? 0 : 2.4;
    blobEnd.position.y = mobile ? 1.6 : 0;
    screens.forEach((holder) => {
      const { side } = holder.userData;
      holder.position.x = mobile ? 0 : side * 2.15;
      holder.position.y = mobile ? 1.05 : 0.1;
      holder.scale.setScalar(mobile ? 0.62 : 1);
    });

    const nodes = [...root.querySelectorAll("[data-k]")];
    keys = [{ y: 0, z: 7 }];
    focusAnchors = [];
    quoteAnchors = [];
    nodes.forEach((el) => {
      const kind = el.dataset.k;
      const y = anchorY(el);
      if (kind === "intro") keys.push({ y, z: -3.5 });
      if (kind === "project") {
        const i = Number(el.dataset.i);
        const z = FIRST_Z - i * SPACING + (mobile ? 5.2 : VIEW);
        keys.push({ y, z });
        focusAnchors[i] = { el, y };
      }
      if (kind === "reviews") keys.push({ y, z: lastZ - 9 });
      if (kind === "quote") {
        keys.push({ y, z: lastZ - 16 - Number(el.dataset.i) * 7 });
        quoteAnchors.push({ el, y });
      }
      if (kind === "cta") keys.push({ y, z: portalZ - 2.5 });
    });
    keys.push({ y: maxScroll + 1, z: portalZ - 4 });
    keys.sort((a, b) => a.y - b.y);
  };

  const depthFor = (y) => {
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (y <= b.y) {
        const t = clamp((y - a.y) / Math.max(1, b.y - a.y));
        return a.z + (b.z - a.z) * t;
      }
    }
    return keys[keys.length - 1].z;
  };

  /* ---------- pointer ---------- */
  // Off-screen until the first move, so nothing reads as hovered on load.
  const pointer = new THREE.Vector2(9, 9);
  const pointerDrift = new THREE.Vector2(0, 0);
  const pointerSmooth = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  let hovered = null;
  const onPointerMove = (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    pointerDrift.copy(pointer);
  };
  const onClick = (event) => {
    if (!hovered) return;
    if (event.target.closest("a, button")) return;
    const { project } = hovered.userData;
    if (project.isExternal) window.open(project.url, "_blank", "noopener");
    else window.location.href = project.url;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("click", onClick);

  /* ---------- loop ---------- */
  const timer = new THREE.Timer();
  let cameraZ = 7;
  let velocity = 0;
  let frame = 0;
  let running = true;
  const lookTarget = new THREE.Vector3(0, 0, 0);
  const hud = {
    depth: root.querySelector("[data-hud-depth]"),
    speed: root.querySelector("[data-hud-speed]"),
    label: root.querySelector("[data-hud-label]"),
    bar: root.querySelector("[data-hud-bar]"),
  };
  let lastLabel = "";

  const render = () => {
    if (!running) return;
    frame = requestAnimationFrame(render);
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const time = reducedMotion ? 0 : timer.getElapsed();
    const scrollY = window.scrollY;

    const targetZ = depthFor(scrollY);
    const ease = reducedMotion ? 1 : 1 - Math.pow(0.0015, dt);
    const prevZ = cameraZ;
    cameraZ += (targetZ - cameraZ) * ease;
    velocity += ((prevZ - cameraZ) / Math.max(dt, 0.001) - velocity) * 0.15;

    pointerSmooth.lerp(pointerDrift, 0.06);

    // How much each screen is "in focus": 1 at its keyframe, falling off either side.
    let lookX = 0;
    let lookY = 0;
    screens.forEach((holder) => {
      const { side, uniforms, glow, index } = holder.userData;
      const focusZ = FIRST_Z - index * SPACING + (mobile ? 5.2 : VIEW);
      const distance = cameraZ - focusZ;
      const focus = Math.exp(-Math.pow(distance / 4.2, 2));
      lookX += focus * (mobile ? 0 : side * 0.9);
      lookY += focus * (mobile ? 0.55 : 0);

      // Screens swing open like doors as the camera approaches.
      const approach = clamp((distance - 0.5) / 16);
      const swing = mobile ? 0.15 : 0.32;
      holder.rotation.y = -side * (swing + smooth(approach) * 1.15) * (mobile ? 0.35 : 1);
      holder.rotation.x = Math.sin(time * 0.6 + index) * 0.025;
      holder.position.y = (mobile ? 1.05 : 0.1) + Math.sin(time * 0.8 + index * 1.7) * 0.06;

      const ahead = holder.position.z - (cameraZ - 0.6);
      // Fade in from the fog, dim while queued behind the current screen.
      const queued = 1 - 0.62 * clamp((-ahead - 8) / 7);
      const visible = clamp((52 + ahead) / 18) * clamp((-ahead - 0.3) / 1.6) * queued;
      uniforms.uOpacity.value = visible;
      uniforms.uTime.value = time;
      uniforms.uShift.value = clamp(Math.abs(velocity) * 0.00042, 0, 0.02);
      uniforms.uBend.value = clamp(velocity * 0.012, -0.5, 0.5);
      holder.userData.hover += ((hovered === holder ? 1 : 0) - holder.userData.hover) * 0.12;
      uniforms.uHover.value = holder.userData.hover;
      glow.material.opacity = (0.25 + focus * 0.55 + holder.userData.hover * 0.4) * visible;
    });

    // Camera: depth from scroll, a little drift from the pointer.
    camera.position.set(pointerSmooth.x * 0.35, pointerSmooth.y * 0.22, cameraZ);
    lookTarget.set(lookX + pointerSmooth.x * 0.25, lookY + pointerSmooth.y * 0.12, cameraZ - 10);
    camera.lookAt(lookTarget);
    camera.rotation.z += velocity * -0.00045;

    // Blob breathes, and boils a little harder when you fly fast.
    blobUniforms.uTime.value = time;
    blobUniforms.uAmp.value += ((reducedMotion ? 0.24 : 0.26 + clamp(Math.abs(velocity) * 0.004, 0, 0.35)) - blobUniforms.uAmp.value) * 0.08;
    // It steps aside as the camera flies past, so the lens never ends up inside it.
    const leave = smooth(clamp((7 - cameraZ) / 9));
    blob.position.set(blobBase.x + leave * (mobile ? 0 : 1.6), blobBase.y + leave * (mobile ? 2.6 : 0.5), 0);
    blob.rotation.y = time * 0.12 + pointerSmooth.x * 0.4;
    blob.rotation.x = time * 0.07 - pointerSmooth.y * 0.3;
    blobEnd.rotation.y = -time * 0.1;

    ringGroup.children.forEach((ring) => {
      ring.rotation.z += ring.userData.spin * dt;
    });
    starMaterial.uniforms.uTime.value = time;
    streakMaterial.uniforms.uStretch.value = clamp(velocity * 0.09, -14, 14);
    gateUniforms.uTime.value = time;
    portalRing.rotation.z = time * 0.2;

    // Portal: pass-through progress feeds the CSS wash on the closing section.
    const through = clamp((portalZ + 6 - cameraZ) / 8);
    // The portal stays a faint beacon behind the reviews and only lights up on approach.
    const approachPortal = smooth(clamp((26 - (cameraZ - portalZ)) / 14));
    portalHalo.material.opacity = 0.1 + 0.5 * approachPortal;
    portalRing.material.opacity = 0.35 + 0.65 * approachPortal;
    gateUniforms.uOpen.value = through;
    gateUniforms.uFade.value = 0.08 + 0.92 * approachPortal;
    root.style.setProperty("--portal", through.toFixed(3));

    // Hover: raycast only the screens that are actually on screen.
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(screens.filter((s) => s.userData.uniforms.uOpacity.value > 0.75).map((s) => s.userData.mesh));
    const next = hits[0]?.object.userData.holder ?? null;
    if (next !== hovered) {
      hovered = next;
      onHover?.(hovered ? hovered.userData.project : null);
    }

    // Section copy follows its screen's focus.
    [...focusAnchors, ...quoteAnchors].forEach((anchor) => {
      if (!anchor) return;
      const f = smooth(clamp(1 - Math.abs(scrollY - anchor.y) / (window.innerHeight * 0.6)));
      if (Math.abs(f - (anchor.f ?? -1)) < 0.002) return;
      anchor.f = f;
      anchor.el.style.setProperty("--f", f.toFixed(3));
      anchor.el.toggleAttribute("data-on", f > 0.35);
    });

    // HUD readouts.
    if (hud.depth) hud.depth.textContent = Math.max(0, 7 - cameraZ).toFixed(2).padStart(6, "0");
    if (hud.speed) hud.speed.textContent = Math.abs(velocity).toFixed(1).padStart(5, "0");
    if (hud.bar) hud.bar.style.transform = `scaleY(${clamp(scrollY / maxScroll).toFixed(4)})`;
    if (hud.label) {
      let label = "Intro";
      focusAnchors.forEach((anchor, i) => {
        if (anchor && scrollY > anchor.y - window.innerHeight * 0.5) label = `${String(i + 1).padStart(2, "0")} ${projects[i].name}`;
      });
      if (quoteAnchors[0] && scrollY > quoteAnchors[0].y - window.innerHeight) label = "Reviews";
      if (through > 0.2) label = "Contact";
      if (label !== lastLabel) {
        hud.label.textContent = label;
        lastLabel = label;
      }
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
  cameraZ = depthFor(window.scrollY);
  render();

  return {
    measure,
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
        if (o.material) {
          o.material.uniforms?.uMap?.value?.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      envTarget.dispose();
      renderer.dispose();
    },
  };
}
