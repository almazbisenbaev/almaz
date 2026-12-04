/**
 * Concept I — Drone Show.
 *
 * A night sky and a swarm of light drones. For every section the swarm flies
 * into a figure: the diamond and the name, a browser window with a project's
 * name in it, a tower of the tools, the rating, a paper plane. Drones the
 * figure does not need land on the field and dim.
 *
 * Each drone is a small spring: it is pulled towards its place in the figure,
 * so a change of figure, a turning figure and a cursor passing through the
 * swarm are all the same sum.
 */
import * as THREE from "three";
import { BOX, FIGURES, buildFigure } from "./formations";

const FOV = 34;
const RAD = Math.PI / 180;
const FLOOR = -BOX.h / 2 - 1.5; // the field the drones take off from
const EYE = FLOOR + 0.9; // the audience's eye level, which is the horizon
const SPRITE = 0.36; // the width of one light with its glow, in units
const RESTING = [0.3, 0.2, 0.1];

const LIGHT_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSeed;
  attribute float aScale;
  uniform float uSize;
  uniform float uTime;
  varying vec3 vColor;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float flicker = 0.88 + 0.12 * sin(uTime * (2.0 + aSeed * 5.0) + aSeed * 60.0);
    vColor = aColor * flicker;
    gl_PointSize = max(uSize * aScale / -mv.z, 2.0);
  }
`;
const LIGHT_FRAGMENT = /* glsl */ `
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    if (d > 1.0) discard;
    float core = smoothstep(0.38, 0.14, d);
    float halo = exp(-d * d * 6.0) * 0.5 * (1.0 - d);
    float top = max(max(vColor.r, vColor.g), vColor.b);
    // The middle of a light burns towards white.
    vec3 colour = vColor * (core * 1.2 + halo) + vec3(core * core * 0.4 * top);
    gl_FragColor = vec4(colour, clamp(max(max(colour.r, colour.g), colour.b), 0.0, 1.0));
  }
`;
const STREAK_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const STREAK_FRAGMENT = /* glsl */ `
  varying vec3 vColor;

  void main() {
    gl_FragColor = vec4(vColor, max(max(vColor.r, vColor.g), vColor.b));
  }
`;
// Light adds to light, and covers the sky behind it only as much as it shines.
const GLOW = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneFactor,
};

export function createDroneShow({ canvas, root, projects, stack, font, reducedMotion, onReady }) {
  const stage = root.querySelector("[data-stage]");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);
  const still = Boolean(reducedMotion);

  /* ---------- the swarm ---------- */
  const N = window.innerWidth < 700 ? 1300 : 2000;
  const pos = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const local = new Float32Array(N * 3); // a drone's place, measured from the point its part turns about
  const home = new Float32Array(N * 3); // and its spot on the field
  const colour = new Float32Array(N * 3);
  const wanted = new Float32Array(N * 3);
  const part = new Int16Array(N).fill(-1); // which part of the figure it flies in; -1 is on the field
  const startAt = new Float32Array(N);
  const stiff = new Float32Array(N);
  const damp = new Float32Array(N);
  const seed = new Float32Array(N);
  const scale = new Float32Array(N).fill(1);
  const streak = new Float32Array(N * 6);
  const streakColour = new Float32Array(N * 6);

  const cols = Math.ceil(Math.sqrt(N * 3.2));
  const rows = Math.ceil(N / cols);
  for (let i = 0; i < N; i += 1) {
    const o = i * 3;
    home[o] = ((i % cols) / (cols - 1) - 0.5) * BOX.w * 1.24;
    home[o + 1] = FLOOR;
    home[o + 2] = 2.5 - (Math.floor(i / cols) / (rows - 1)) * 18.5;
    pos.set([home[o], FLOOR, home[o + 2]], o);
    colour.set(RESTING, o);
    wanted.set(RESTING, o);
    seed[i] = Math.random();
    stiff[i] = 22 + Math.random() * 20;
    damp[i] = 2 * Math.sqrt(stiff[i]) * 0.8;
  }

  const lightUniforms = { uSize: { value: 100 }, uTime: { value: 0 } };
  const lightMaterial = new THREE.ShaderMaterial({ vertexShader: LIGHT_VERTEX, fragmentShader: LIGHT_FRAGMENT, uniforms: lightUniforms, ...GLOW });
  const streakMaterial = new THREE.ShaderMaterial({ vertexShader: STREAK_VERTEX, fragmentShader: STREAK_FRAGMENT, ...GLOW });

  const swarmGeometry = new THREE.BufferGeometry();
  const posAttribute = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const colourAttribute = new THREE.BufferAttribute(colour, 3).setUsage(THREE.DynamicDrawUsage);
  swarmGeometry.setAttribute("position", posAttribute);
  swarmGeometry.setAttribute("aColor", colourAttribute);
  swarmGeometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  swarmGeometry.setAttribute("aScale", new THREE.BufferAttribute(scale, 1));
  const swarm = new THREE.Points(swarmGeometry, lightMaterial);
  swarm.frustumCulled = false;

  const streakGeometry = new THREE.BufferGeometry();
  const streakAttribute = new THREE.BufferAttribute(streak, 3).setUsage(THREE.DynamicDrawUsage);
  const streakColourAttribute = new THREE.BufferAttribute(streakColour, 3).setUsage(THREE.DynamicDrawUsage);
  streakGeometry.setAttribute("position", streakAttribute);
  streakGeometry.setAttribute("aColor", streakColourAttribute);
  const streaks = new THREE.LineSegments(streakGeometry, streakMaterial);
  streaks.frustumCulled = false;

  // Stars, far behind, so the swarm slides in front of them.
  const STARS = 300;
  const starPos = new Float32Array(STARS * 3);
  const starColour = new Float32Array(STARS * 3);
  const starSeed = new Float32Array(STARS);
  const starScale = new Float32Array(STARS);
  for (let i = 0; i < STARS; i += 1) {
    const height = Math.random();
    starPos.set([(Math.random() - 0.5) * 150, EYE + 1 + height * 58, -70 - Math.random() * 40], i * 3);
    const shine = (0.2 + Math.random() * 0.55) * Math.min(1, 0.25 + height * 2.2);
    starColour.set([shine * 0.82, shine * 0.9, shine], i * 3);
    starSeed[i] = Math.random();
    starScale[i] = 2.2 + Math.random() * 2.4;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeometry.setAttribute("aColor", new THREE.BufferAttribute(starColour, 3));
  starGeometry.setAttribute("aSeed", new THREE.BufferAttribute(starSeed, 1));
  starGeometry.setAttribute("aScale", new THREE.BufferAttribute(starScale, 1));
  const stars = new THREE.Points(starGeometry, lightMaterial);
  stars.frustumCulled = false;
  scene.add(stars, streaks, swarm);

  /* ---------- camera ---------- */
  const view = { w: 1, h: 1 };
  const pointer = new THREE.Vector2(0, 0);
  const drift = new THREE.Vector2(0, 0);
  let distance = 26;
  let dirty = true;

  // The show's box is fitted into the stage; the eye stays down at the horizon.
  const measure = () => {
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
    const rect = stage.getBoundingClientRect();
    const focal = view.h / 2 / Math.tan((FOV * RAD) / 2);
    const unit = Math.min(rect.width / BOX.w, rect.height / BOX.h) * 0.96; // pixels to a unit, where the figures hang
    distance = focal / unit;
    const offsetX = -(rect.left + rect.width / 2 - view.w / 2);
    const offsetY = EYE * unit - (rect.top + rect.height / 2 - view.h / 2);
    camera.setViewOffset(view.w, view.h, offsetX, offsetY, view.w, view.h);
    lightUniforms.uSize.value = SPRITE * focal * renderer.getPixelRatio();
    // The page paints its sky down to the same horizon.
    root.style.setProperty("--ds-horizon", `${Math.round(view.h / 2 - offsetY)}px`);
    dirty = true;
  };

  /* ---------- flying a figure ---------- */
  const env = { budget: Math.floor(N * 0.97), font, projects, stack, project: 0 };
  let figure = []; // the parts in the air: { key, pivot, turn, indices, m }
  let showing = -1;
  let now = 0;

  // `count` of `list`, spread evenly along it.
  const spread = (list, count) => list.filter((_, k) => Math.floor(((k + 1) * count) / list.length) > Math.floor((k * count) / list.length));

  const fly = (parts) => {
    const taken = new Uint8Array(N);
    const next = parts.map((p) => ({ key: p.key, pivot: p.pivot, turn: p.turn, points: p.points, indices: null, m: new Float32Array(9) }));
    // A part that is already up there keeps its drones, so it does not stir.
    next.forEach((p, index) => {
      const old = figure.find((q) => q.key === p.key && q.indices.length === p.points.length);
      if (!old) return;
      p.indices = old.indices;
      old.indices.forEach((i, k) => {
        taken[i] = 1;
        part[i] = index;
        wanted.set(p.points[k].slice(3), i * 3);
      });
    });

    // The rest are shared out from left to right, so their paths rarely cross.
    const places = [];
    next.forEach((p, index) => {
      if (!p.indices) p.points.forEach((point, k) => places.push([index, k, point[0]]));
    });
    const flying = [];
    const resting = [];
    for (let i = 0; i < N; i += 1) {
      if (!taken[i]) (part[i] >= 0 ? flying : resting).push(i);
    }
    places.length = Math.min(places.length, flying.length + resting.length);
    const crew = flying.length >= places.length ? spread(flying, places.length) : flying.concat(spread(resting, places.length - flying.length));
    crew.sort((a, b) => pos[a * 3] - pos[b * 3]);
    places.sort((a, b) => a[2] - b[2]);
    next.forEach((p) => {
      if (!p.indices) p.indices = [];
    });
    crew.forEach((i, n) => {
      const [index, k, x] = places[n];
      const p = next[index];
      const point = p.points[k];
      taken[i] = 1;
      part[i] = index;
      p.indices[k] = i;
      local.set([point[0] - p.pivot[0], point[1] - p.pivot[1], point[2] - p.pivot[2]], i * 3);
      wanted.set(point.slice(3), i * 3);
      // They set off in a wave across the sky.
      startAt[i] = now + (x / BOX.w + 0.5) * 0.5 + Math.random() * 0.3;
    });
    // A drone with no place in the figure goes home.
    for (let i = 0; i < N; i += 1) {
      if (taken[i] || part[i] < 0) continue;
      part[i] = -1;
      wanted.set(RESTING, i * 3);
      startAt[i] = now + Math.random() * 0.5;
    }
    next.forEach((p) => {
      p.indices = p.indices.filter((i) => i !== undefined);
      delete p.points;
    });
    figure = next;
    if (still) settle();
    dirty = true;
  };

  const turnParts = () => {
    figure.forEach((p) => {
      const [rx, ry, rz] = p.turn(still ? 0 : now);
      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      const cz = Math.cos(rz);
      const sz = Math.sin(rz);
      // Spin (y) first, then lean the whole part towards the audience (x).
      p.m.set([cy * cz, -cy * sz, sy, sx * sy * cz + cx * sz, -sx * sy * sz + cx * cz, -sx * cy, -cx * sy * cz + sx * sz, cx * sy * sz + sx * cz, cx * cy]);
    });
  };

  const place = [0, 0, 0];
  const placeOf = (i) => {
    const o = i * 3;
    if (part[i] < 0) {
      place[0] = home[o];
      place[1] = home[o + 1];
      place[2] = home[o + 2];
      return;
    }
    const p = figure[part[i]];
    const m = p.m;
    const x = local[o];
    const y = local[o + 1];
    const z = local[o + 2];
    place[0] = p.pivot[0] + m[0] * x + m[1] * y + m[2] * z;
    place[1] = p.pivot[1] + m[3] * x + m[4] * y + m[5] * z;
    place[2] = p.pivot[2] + m[6] * x + m[7] * y + m[8] * z;
  };

  // With motion turned down, every drone is simply where it belongs.
  function settle() {
    turnParts();
    for (let i = 0; i < N; i += 1) {
      placeOf(i);
      pos.set(place, i * 3);
      colour.set(wanted.subarray(i * 3, i * 3 + 3), i * 3);
    }
    vel.fill(0);
    streakColour.fill(0);
    posAttribute.needsUpdate = true;
    colourAttribute.needsUpdate = true;
    streakColourAttribute.needsUpdate = true;
  }

  /* ---------- the cursor ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const aim = { on: false, x: 0, y: 0 };
  const onMove = (event) => {
    pointer.set((event.clientX / view.w) * 2 - 1, (event.clientY / view.h) * 2 - 1);
    aim.on = true;
  };
  const onLeave = () => {
    aim.on = false;
  };
  const onUp = (event) => {
    if (event.pointerType !== "mouse") aim.on = false;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onMove, { passive: true });
  window.addEventListener("pointerup", onUp, { passive: true });
  window.addEventListener("pointercancel", onLeave, { passive: true });
  document.addEventListener("pointerleave", onLeave);

  const REACH = 1.5; // how close a drone lets the cursor come
  const simulate = (dt) => {
    turnParts();
    if (aim.on) {
      // Where the cursor's line of sight crosses the plane the figures hang in.
      ndc.set(pointer.x, -pointer.y);
      raycaster.setFromCamera(ndc, camera);
      const { origin, direction } = raycaster.ray;
      const t = -origin.z / direction.z;
      aim.x = origin.x + direction.x * t;
      aim.y = origin.y + direction.y * t;
    }
    const fade = 1 - Math.exp(-dt * 5);
    for (let i = 0; i < N; i += 1) {
      const o = i * 3;
      placeOf(i);
      const since = now - startAt[i];
      const go = since <= 0 ? 0 : Math.min(1, since / 0.45);
      const k = stiff[i] * go;
      let ax = (place[0] - pos[o]) * k - vel[o] * damp[i];
      let ay = (place[1] - pos[o + 1]) * k - vel[o + 1] * damp[i];
      const az = (place[2] - pos[o + 2]) * k - vel[o + 2] * damp[i];
      if (part[i] >= 0) {
        // A drone never hangs quite still.
        const s = seed[i];
        ax += Math.sin(now * (1.3 + s) + s * 40) * 0.9;
        ay += Math.sin(now * (1.7 + s * 0.7) + s * 70) * 0.9;
        if (aim.on) {
          const dx = pos[o] - aim.x;
          const dy = pos[o + 1] - aim.y;
          const d = Math.hypot(dx, dy);
          if (d < REACH && d > 0.001) {
            const push = (1 - d / REACH) ** 2 * 150;
            ax += (dx / d) * push;
            ay += (dy / d) * push;
          }
        }
      }
      vel[o] += ax * dt;
      vel[o + 1] += ay * dt;
      vel[o + 2] += az * dt;
      pos[o] += vel[o] * dt;
      pos[o + 1] += vel[o + 1] * dt;
      pos[o + 2] += vel[o + 2] * dt;
      if (go > 0) {
        colour[o] += (wanted[o] - colour[o]) * fade;
        colour[o + 1] += (wanted[o + 1] - colour[o + 1]) * fade;
        colour[o + 2] += (wanted[o + 2] - colour[o + 2]) * fade;
      }
      // A fast drone draws a short line of light behind it.
      const speed = Math.hypot(vel[o], vel[o + 1], vel[o + 2]);
      const glow = Math.min(1, speed / 8) * 0.6;
      const s = i * 6;
      streak[s] = pos[o] - vel[o] * 0.05;
      streak[s + 1] = pos[o + 1] - vel[o + 1] * 0.05;
      streak[s + 2] = pos[o + 2] - vel[o + 2] * 0.05;
      streak[s + 3] = pos[o];
      streak[s + 4] = pos[o + 1];
      streak[s + 5] = pos[o + 2];
      streakColour[s + 3] = colour[o] * glow;
      streakColour[s + 4] = colour[o + 1] * glow;
      streakColour[s + 5] = colour[o + 2] * glow;
    }
    posAttribute.needsUpdate = true;
    colourAttribute.needsUpdate = true;
    streakAttribute.needsUpdate = true;
    streakColourAttribute.needsUpdate = true;
  };

  /* ---------- loop ---------- */
  let running = true;
  let frame = 0;
  let last = performance.now() / 1000;
  const tick = () => {
    if (!running) return;
    frame = requestAnimationFrame(tick);
    const t = performance.now() / 1000;
    const dt = Math.min(1 / 30, t - last);
    last = t;
    if (still) {
      if (!dirty) return;
    } else {
      now += dt;
      simulate(dt);
      drift.lerp(pointer, 1 - Math.exp(-dt * 2.5));
      lightUniforms.uTime.value = now;
    }
    dirty = false;
    // The audience shifts its weight: near lights slide against far ones.
    camera.position.set(drift.x * 0.6, EYE - drift.y * 0.3, distance);
    camera.rotation.set(0, 0, 0);
    renderer.render(scene, camera);
  };
  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      last = performance.now() / 1000;
      tick();
    }
  };
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", onVisibility);

  measure();
  tick();
  onReady?.();

  const show = (index) => {
    if (!FIGURES[index]) return;
    showing = index;
    fly(buildFigure(FIGURES[index], env));
  };

  return {
    show(index) {
      if (index !== showing) show(index);
    },
    setProject(index) {
      if (index === env.project) return;
      env.project = index;
      if (FIGURES[showing] === "work") show(showing);
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", onVisibility);
      [swarmGeometry, streakGeometry, starGeometry, lightMaterial, streakMaterial].forEach((thing) => thing.dispose());
      renderer.dispose();
    },
  };
}
