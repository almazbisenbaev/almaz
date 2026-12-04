/**
 * Concept G — Impression.
 *
 * A pin screen: thousands of metal pins in a frame, each free to slide. Every
 * screen of the site is pressed into them as a relief, a project's cover
 * shows up in the colour of the pin heads, and the cursor pushes pins out the
 * way a hand behind the toy would.
 *
 * All the pins are one instanced mesh. A pin reads its height and colour from
 * two small textures (the screen it is leaving and the one it is taking), and
 * its shading from the heights of its neighbours.
 */
import * as THREE from "three";
import { textureUrl } from "../_shared/noise.glsl";
import { RELIEFS, SS, paintRelief } from "./reliefs";

const PITCH = 0.1; // between pins in a row
const ROW = Math.sqrt(3) / 2; // rows are packed like a honeycomb
const DEPTH = 1.05; // how far a pin can come out
const LENGTH = 1.9;
const FRAME = 0.34;
const FOV = 30;
const RAD = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const VERTEX = /* glsl */ `
  attribute vec2 aOffset;
  attribute vec2 aCell;
  uniform sampler2D uHeightA;
  uniform sampler2D uHeightB;
  uniform sampler2D uTintA;
  uniform sampler2D uTintB;
  uniform sampler2D uTrail;
  uniform float uProgress;
  uniform float uDepth;
  uniform float uRadius;
  uniform float uLength;
  uniform float uAspect;
  uniform vec2 uTexel;
  uniform vec2 uOrigin;
  varying vec3 vBase;
  varying float vShade;
  varying vec2 vLocal;
  varying float vCap;
  varying float vAlong;

  // A change of screen spreads from uOrigin: 0 before it reaches a pin, 1 after.
  float stage(vec2 uv) {
    float d = distance(uv * vec2(uAspect, 1.0), uOrigin * vec2(uAspect, 1.0)) / length(vec2(uAspect, 1.0));
    return clamp(uProgress * 2.4 - d * 1.4, 0.0, 1.0);
  }

  float heightAt(vec2 uv) {
    float t = stage(uv);
    float e = t * t * (3.0 - 2.0 * t);
    float h = mix(texture2D(uHeightA, uv).r, texture2D(uHeightB, uv).r, e);
    // Pins fall back as the wave passes, then come out again.
    h *= 1.0 - 0.6 * sin(t * 3.14159265);
    return h + texture2D(uTrail, uv).r * 0.46;
  }

  void main() {
    float h = heightAt(aCell);
    float hl = heightAt(aCell - vec2(uTexel.x, 0.0));
    float hr = heightAt(aCell + vec2(uTexel.x, 0.0));
    float hd = heightAt(aCell - vec2(0.0, uTexel.y));
    float hu = heightAt(aCell + vec2(0.0, uTexel.y));

    // Light the field of pins as if it were one surface, and darken a pin
    // that sits lower than the ones around it.
    vec3 n = normalize(vec3(-(hr - hl) * 3.2, -(hu - hd) * 3.2, 1.0));
    vec3 light = normalize(vec3(-0.5, 0.62, 0.6));
    float lit = max(dot(n, light), 0.0) / light.z;
    float sunk = clamp(((hl + hr + hd + hu) * 0.25 - h) * 3.0, 0.0, 1.0);
    vShade = lit * (1.0 - 0.62 * sunk) * (0.7 + 0.44 * h);

    float t = stage(aCell);
    vec4 tint = mix(texture2D(uTintA, aCell), texture2D(uTintB, aCell), t * t * (3.0 - 2.0 * t));
    vBase = mix(vec3(0.72, 0.74, 0.77), tint.rgb, tint.a);

    vec3 p = position;
    vLocal = p.xy / uRadius;
    vCap = step(0.5, normal.z);
    vAlong = clamp(1.0 + p.z / uLength * 3.0, 0.0, 1.0);
    p.xy += aOffset;
    p.z += h * uDepth;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vBase;
  varying float vShade;
  varying vec2 vLocal;
  varying float vCap;
  varying float vAlong;

  void main() {
    vec3 colour;
    if (vCap > 0.5) {
      // Each head is a small dome with its own glint.
      float r2 = dot(vLocal, vLocal);
      vec3 n = normalize(vec3(vLocal * 0.9, sqrt(max(1.0 - r2 * 0.72, 0.06))));
      vec3 light = normalize(vec3(-0.5, 0.62, 0.6));
      float d = max(dot(n, light), 0.0);
      float glint = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 60.0);
      colour = vBase * (0.2 + 0.95 * vShade * d) + glint * 0.5 * min(vShade, 1.2);
      colour *= 1.0 - smoothstep(0.7, 1.05, r2) * 0.55;
    } else {
      colour = vBase * (0.06 + 0.2 * vShade) * (0.4 + 0.6 * vAlong);
    }
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createImpression({ canvas, root, projects, stack, font, reducedMotion, onReady }) {
  const stage = root.querySelector("[data-stage]");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
  const board = new THREE.Group();
  scene.add(board);
  scene.add(new THREE.HemisphereLight("#ffffff", "#8a8a90", 1.6));
  const key = new THREE.DirectionalLight("#ffffff", 2.4);
  key.position.set(-5, 7, 9);
  scene.add(key);

  const env = { font, projects, stack, covers: [], project: 0 };
  const uniforms = {
    uHeightA: { value: null },
    uHeightB: { value: null },
    uTintA: { value: null },
    uTintB: { value: null },
    uTrail: { value: null },
    uProgress: { value: 1 },
    uDepth: { value: DEPTH },
    uRadius: { value: 1 },
    uLength: { value: LENGTH },
    uAspect: { value: 1 },
    uTexel: { value: new THREE.Vector2() },
    uOrigin: { value: new THREE.Vector2(0.5, 0.5) },
  };
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms });
  const frameMaterial = new THREE.MeshStandardMaterial({ color: "#1b1b1e", roughness: 0.42, metalness: 0.1 });
  const plateMaterial = new THREE.MeshBasicMaterial({ color: "#070708" });

  /* ---------- the board, rebuilt when the grid changes ---------- */
  let grid = { cols: 0, rows: 0 };
  let size = { w: 1, h: 1 };
  let built = []; // meshes and textures of the current board
  let slots = []; // [leaving, showing]: { h, t, height, tint }
  let trail = null;
  let trailBytes = null;
  let hitPlane = null;
  let showing = RELIEFS[0];

  const makeSlot = (W, H) => {
    const slot = {};
    ["h", "t"].forEach((name) => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      slot[name] = c.getContext("2d", { willReadFrequently: false });
    });
    slot.height = new THREE.CanvasTexture(slot.h.canvas);
    slot.tint = new THREE.CanvasTexture(slot.t.canvas);
    slot.tint.colorSpace = THREE.SRGBColorSpace;
    [slot.height, slot.tint].forEach((texture) => {
      texture.minFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
    });
    return slot;
  };
  const paint = (slot, id) => {
    const { width, height } = slot.h.canvas;
    if (id) paintRelief(id, slot.h, slot.t, width, height, env);
    else {
      slot.h.fillStyle = "#000";
      slot.h.fillRect(0, 0, width, height);
      slot.t.clearRect(0, 0, width, height);
    }
    slot.height.needsUpdate = true;
    slot.tint.needsUpdate = true;
  };
  const bind = () => {
    uniforms.uHeightA.value = slots[0].height;
    uniforms.uTintA.value = slots[0].tint;
    uniforms.uHeightB.value = slots[1].height;
    uniforms.uTintB.value = slots[1].tint;
  };

  const build = (cols, rows) => {
    built.forEach((thing) => {
      if (thing.isMesh) {
        board.remove(thing);
        thing.geometry.dispose();
      } else thing.dispose();
    });
    built = [];
    grid = { cols, rows };
    size = { w: (cols + 0.5) * PITCH, h: rows * ROW * PITCH };

    // One six-sided pin, its head at z = 0.
    const radius = (PITCH / Math.sqrt(3)) * 0.93;
    const pin = new THREE.CylinderGeometry(radius, radius, LENGTH, 6, 1);
    pin.rotateX(Math.PI / 2);
    pin.translate(0, 0, -LENGTH / 2);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = pin.index;
    geometry.setAttribute("position", pin.attributes.position);
    geometry.setAttribute("normal", pin.attributes.normal);
    const offsets = new Float32Array(cols * rows * 2);
    const cells = new Float32Array(cols * rows * 2);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const i = (r * cols + c) * 2;
        const x = c + 0.5 + (r & 1) * 0.5;
        offsets[i] = x * PITCH - size.w / 2;
        offsets[i + 1] = size.h / 2 - (r + 0.5) * ROW * PITCH;
        cells[i] = x / (cols + 0.5);
        cells[i + 1] = 1 - (r + 0.5) / rows;
      }
    }
    geometry.setAttribute("aOffset", new THREE.InstancedBufferAttribute(offsets, 2));
    geometry.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
    geometry.instanceCount = cols * rows;
    const pins = new THREE.Mesh(geometry, material);
    pins.frustumCulled = false;
    board.add(pins);
    built.push(pins);

    // The frame, the plate behind the pins, and a sheet to catch the cursor.
    const depth = LENGTH + 0.3;
    const z = 0.3 - depth / 2;
    [
      [size.w + FRAME * 2, FRAME, 0, size.h / 2 + FRAME / 2],
      [size.w + FRAME * 2, FRAME, 0, -size.h / 2 - FRAME / 2],
      [FRAME, size.h, -size.w / 2 - FRAME / 2, 0],
      [FRAME, size.h, size.w / 2 + FRAME / 2, 0],
    ].forEach(([w, h, x, y]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), frameMaterial);
      bar.position.set(x, y, z);
      board.add(bar);
      built.push(bar);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(size.w + 0.1, size.h + 0.1), plateMaterial);
    plate.position.z = -LENGTH * 0.6;
    board.add(plate);
    hitPlane = new THREE.Mesh(new THREE.PlaneGeometry(size.w, size.h), new THREE.MeshBasicMaterial({ visible: false }));
    hitPlane.position.z = DEPTH * 0.3;
    board.add(hitPlane);
    built.push(plate, hitPlane);

    const W = Math.round((cols + 0.5) * SS);
    const H = Math.round(rows * ROW * SS);
    slots = [makeSlot(W, H), makeSlot(W, H)];
    slots.forEach((slot) => built.push(slot.height, slot.tint));
    paint(slots[0], null);
    paint(slots[1], showing);
    bind();

    trail = new Float32Array(cols * rows);
    trailBytes = new Uint8Array(cols * rows);
    const trailTexture = new THREE.DataTexture(trailBytes, cols, rows, THREE.RedFormat, THREE.UnsignedByteType);
    trailTexture.magFilter = THREE.LinearFilter;
    trailTexture.minFilter = THREE.LinearFilter;
    trailTexture.needsUpdate = true;
    uniforms.uTrail.value = trailTexture;
    built.push(trailTexture);

    uniforms.uRadius.value = radius;
    uniforms.uAspect.value = size.w / size.h;
    uniforms.uTexel.value.set(1 / (cols + 0.5), 1 / rows);
  };

  /* ---------- camera ---------- */
  const view = { w: 1, h: 1 };
  let distance = 30;
  const corner = new THREE.Vector3();
  const pointer = new THREE.Vector2(0, 0);
  const drift = new THREE.Vector2(0, 0);
  const TILT = -0.2;

  // Pick a grid for the stage's shape, then fit the framed board into it.
  const measure = () => {
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
    camera.clearViewOffset();
    const rect = stage.getBoundingClientRect();
    const aspect = clamp(rect.width / rect.height, 0.7, 3.2);
    const budget = view.w < 700 ? 6800 : 15500;
    const cols = Math.round(Math.sqrt(budget * aspect * ROW));
    const rows = Math.round(cols / (aspect * ROW));
    if (cols !== grid.cols || rows !== grid.rows) build(cols, rows);

    board.rotation.set(TILT, 0, 0);
    board.updateMatrixWorld();
    const focal = view.h / 2 / Math.tan((FOV * RAD) / 2);
    const box = { x0: 0, x1: 0, y0: 0, y1: 0 };
    for (let pass = 0; pass < 7; pass += 1) {
      camera.position.set(0, 0, distance);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      box.x0 = box.y0 = Infinity;
      box.x1 = box.y1 = -Infinity;
      for (let i = 0; i < 8; i += 1) {
        corner
          .set((i & 1 ? 1 : -1) * (size.w / 2 + FRAME), (i & 2 ? 1 : -1) * (size.h / 2 + FRAME), i & 4 ? DEPTH * 0.7 : -LENGTH)
          .applyMatrix4(board.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse);
        const x = (corner.x / -corner.z) * focal;
        const y = (-corner.y / -corner.z) * focal;
        box.x0 = Math.min(box.x0, x);
        box.x1 = Math.max(box.x1, x);
        box.y0 = Math.min(box.y0, y);
        box.y1 = Math.max(box.y1, y);
      }
      // A little room is left for the board to lean into.
      distance *= clamp(Math.max((box.x1 - box.x0) / rect.width, (box.y1 - box.y0) / rect.height) * 1.03, 0.4, 2.5);
    }
    camera.setViewOffset(
      view.w,
      view.h,
      (box.x0 + box.x1) / 2 - (rect.left + rect.width / 2 - view.w / 2),
      (box.y0 + box.y1) / 2 - (rect.top + rect.height / 2 - view.h / 2),
      view.w,
      view.h
    );
    heat = 4;
  };

  /* ---------- changing what is pressed in ---------- */
  let heat = 4; // frames still to draw
  let now = performance.now() / 1000;
  let change = null; // { start, duration }
  const hit = { on: false, u: 0.5, v: 0.5 };

  const press = (id) => {
    showing = id;
    slots.reverse();
    paint(slots[1], id);
    bind();
    uniforms.uOrigin.value.set(hit.on ? hit.u : 0.5, hit.on ? hit.v : 0.5);
    if (reducedMotion) {
      uniforms.uProgress.value = 1;
      change = null;
    } else {
      uniforms.uProgress.value = 0;
      change = { start: now, duration: 1.25 };
    }
    heat = 4;
  };

  projects.forEach((project, i) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      // A cover that arrives late is drawn straight into the screen that shows it.
      if (showing === "work" && i === env.project) {
        paint(slots[1], "work");
        heat = 4;
      }
    };
    image.src = textureUrl(project.image, 828);
    env.covers[i] = image;
  });

  /* ---------- the cursor ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const onMove = (event) => {
    pointer.set((event.clientX / view.w) * 2 - 1, (event.clientY / view.h) * 2 - 1);
    ndc.set(pointer.x, -pointer.y);
    raycaster.setFromCamera(ndc, camera);
    const found = hitPlane ? raycaster.intersectObject(hitPlane)[0] : null;
    hit.on = Boolean(found);
    if (found) {
      hit.u = found.uv.x;
      hit.v = found.uv.y;
    }
  };
  const onLeave = () => {
    hit.on = false;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);

  // Pins near the cursor are pushed out, and sink back slowly once it has gone.
  let alive = false;
  const updateTrail = (dt) => {
    if (!alive && !hit.on) return;
    const { cols, rows } = grid;
    const fade = Math.exp(-dt * 2.4);
    alive = false;
    for (let i = 0; i < trail.length; i += 1) {
      const v = trail[i] * fade;
      trail[i] = v < 0.004 ? 0 : v;
      if (v >= 0.004) alive = true;
    }
    if (hit.on) {
      const reach = Math.max(5, cols * 0.045);
      const cx = hit.u * (cols + 0.5) - 0.5;
      const cy = (1 - hit.v) * rows - 0.5;
      const span = Math.ceil(reach * 2.4);
      for (let r = Math.max(0, Math.floor(cy - span)); r <= Math.min(rows - 1, Math.ceil(cy + span)); r += 1) {
        for (let c = Math.max(0, Math.floor(cx - span)); c <= Math.min(cols - 1, Math.ceil(cx + span)); c += 1) {
          const dx = c + (r & 1) * 0.5 - cx;
          const dy = (r - cy) * ROW;
          const g = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
          const i = r * cols + c;
          if (g > trail[i]) trail[i] = g;
        }
      }
      alive = true;
    }
    // The texture's first row is the bottom of the board.
    for (let r = 0; r < rows; r += 1) {
      const from = r * cols;
      const to = (rows - 1 - r) * cols;
      for (let c = 0; c < cols; c += 1) trailBytes[to + c] = trail[from + c] * 255;
    }
    uniforms.uTrail.value.needsUpdate = true;
    heat = Math.max(heat, 2);
  };

  /* ---------- loop ---------- */
  let running = true;
  let frame = 0;
  let last = now;
  const tick = () => {
    if (!running) return;
    frame = requestAnimationFrame(tick);
    now = performance.now() / 1000;
    const dt = Math.min(0.05, now - last);
    last = now;
    if (change) {
      const t = clamp((now - change.start) / change.duration);
      uniforms.uProgress.value = t;
      if (t >= 1) change = null;
      heat = 4;
    }
    if (!reducedMotion) {
      updateTrail(dt);
      const before = drift.x + drift.y;
      drift.lerp(pointer, 1 - Math.exp(-dt * 3));
      if (Math.abs(drift.x + drift.y - before) > 0.0004) heat = Math.max(heat, 2);
    }
    if (heat <= 0) return;
    heat -= 1;
    // The board leans a little towards the cursor, which is what shows the relief.
    board.rotation.set(TILT + drift.y * 0.04, drift.x * 0.075, 0);
    renderer.render(scene, camera);
  };
  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      last = performance.now() / 1000;
      heat = 4;
      tick();
    }
  };
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", onVisibility);

  measure();
  if (!reducedMotion) {
    uniforms.uProgress.value = 0;
    change = { start: now + 0.35, duration: 1.5 };
  }
  tick();
  onReady?.();

  return {
    show(index) {
      const id = RELIEFS[index];
      if (id && id !== showing) press(id);
    },
    setProject(index) {
      if (index === env.project) return;
      env.project = index;
      if (showing === "work") press("work");
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", onVisibility);
      built.forEach((thing) => (thing.isMesh ? thing.geometry.dispose() : thing.dispose()));
      material.dispose();
      frameMaterial.dispose();
      plateMaterial.dispose();
      renderer.dispose();
    },
  };
}
