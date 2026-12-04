import * as THREE from "three";
import { brilliantGeometry, GEM_FRAGMENT, GEM_VERTEX, NORMAL_FRAGMENT, NORMAL_VERTEX } from "@/components/diamond/gem";

/**
 * Brilliant: "Almaz" means diamond, so a cut stone is the logo and the control.
 *
 * Turning the stone changes the project: the cover beside it is swapped, and
 * the room the stone reflects is repainted with that cover, so its colour comes
 * from the work. As the page scrolls the stone leaves the hero, docks beside
 * the wordmark in the navigation, and comes back out for the closing section.
 *
 * The scene is laid out in CSS pixels (one world unit = one pixel at z = 0), so
 * everything is placed by reading the rectangles of `[data-slot]` elements.
 */

const TAU = Math.PI * 2;
const FOV = 26;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const damp = (dt, rate) => 1 - Math.exp(-dt * rate);

const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ROUNDED = /* glsl */ `
  float roundedBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }
`;

const SHADOW_FRAGMENT = /* glsl */ `
  uniform vec2 uSize;
  uniform vec2 uBox;
  uniform float uRadius;
  uniform float uBlur;
  uniform float uAlpha;
  uniform vec3 uColor;
  varying vec2 vUv;
  ${ROUNDED}
  void main() {
    float d = roundedBox((vUv - 0.5) * uSize, uBox * 0.5, uRadius);
    float a = 1.0 - smoothstep(-uBlur, uBlur, d);
    a = a * a * uAlpha;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

// The light the stone throws on the page behind it: short streaks of spectrum
// that swing round as it turns.
const FLECK_VERTEX = /* glsl */ `
  attribute vec4 aSeed;
  uniform vec2 uCentre;
  uniform float uRadius;
  uniform float uSpin;
  uniform float uSquash;
  varying vec2 vUv;
  varying float vFlicker;
  varying float vHue;
  void main() {
    float angle = aSeed.x + uSpin * aSeed.z;
    float ring = uRadius * (0.5 + aSeed.y * 1.75);
    vec2 centre = uCentre + vec2(cos(angle), sin(angle) * uSquash) * ring;
    float len = uRadius * (0.14 + 0.3 * aSeed.w);
    float wid = len * (0.14 + 0.2 * fract(aSeed.w * 7.3));
    float rot = angle + (fract(aSeed.w * 3.7) - 0.5) * 1.4;
    vec2 p = position.xy * vec2(len, wid);
    p = mat2(cos(rot), sin(rot), -sin(rot), cos(rot)) * p;
    vUv = uv;
    vFlicker = 0.5 + 0.5 * sin(uSpin * (4.0 + aSeed.y * 7.0) * aSeed.z + aSeed.x * 9.0);
    vHue = fract(aSeed.x * 0.37 + aSeed.w);
    gl_Position = projectionMatrix * viewMatrix * vec4(centre + p, 0.0, 1.0);
  }
`;

const FLECK_FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  varying vec2 vUv;
  varying float vFlicker;
  varying float vHue;
  void main() {
    vec2 q = abs(vUv - 0.5) * 2.0;
    float shape = smoothstep(1.0, 0.15, q.x) * smoothstep(1.0, 0.0, q.y);
    float a = shape * shape * pow(vFlicker, 2.5) * uAlpha;
    vec3 rainbow = 0.5 + 0.5 * cos(6.2831853 * (vUv.x * 0.75 + vHue + vec3(0.0, 0.33, 0.67)));
    vec3 color = mix(vec3(1.0), rainbow, 0.82);
    gl_FragColor = vec4(color * a, a);
    #include <colorspace_fragment>
  }
`;

export function createBrilliant({ canvas, root, projects, reducedMotion, onSelect, onReady }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const normalScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 10000);

  const slots = {
    cover: root.querySelector('[data-slot="cover"]'),
    hero: root.querySelector('[data-slot="gem"]'),
    logo: root.querySelector('[data-slot="logo"]'),
    cta: root.querySelector('[data-slot="cta"]'),
  };
  const stage = root.querySelector("[data-stage]");

  const unit = new THREE.PlaneGeometry(1, 1);
  const flat = (fragmentShader, uniforms, order) => {
    const mesh = new THREE.Mesh(
      unit,
      new THREE.ShaderMaterial({
        vertexShader: QUAD_VERTEX,
        fragmentShader,
        uniforms,
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };

  /* ---------- project covers ---------- */
  // The covers themselves are ordinary images in the page. The stone only
  // needs them to paint its reflections; until one has loaded, the project's
  // own colour stands in for it.
  const count = projects.length;
  const swatch = (tone) => {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 10;
    const ctx = c.getContext("2d");
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, 16, 10);
    return c;
  };
  const images = projects.map((p) => swatch(p.tone));

  /* ---------- the room the stone reflects ---------- */
  const makeRoom = () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    return { canvas: c, ctx: c.getContext("2d"), texture };
  };

  // A photographer's set, drawn flat (the canvas wraps round the stone, top
  // edge overhead): a dark room, one big soft light above, white and black
  // cards for contrast, and the project's cover hung large all the way round,
  // so most of the colour the stone throws back comes from the work itself.
  const paintRoom = (room, index) => {
    const { ctx, canvas: c, texture } = room;
    const W = c.width;
    const H = c.height;
    const image = images[index];
    const wall = ctx.createLinearGradient(0, 0, 0, H);
    wall.addColorStop(0, "#3a3e4c");
    wall.addColorStop(0.5, "#191b24");
    wall.addColorStop(1, "#07080c");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, H);

    // The cover, three times round, a little richer than life.
    const tiles = 3;
    const tile = W / tiles;
    ctx.save();
    if ("filter" in ctx) ctx.filter = "saturate(1.5) contrast(1.08)";
    for (let k = 0; k < tiles; k += 1) {
      ctx.drawImage(image, k * tile + tile * 0.05, H * 0.2, tile * 0.9, H * 0.56);
    }
    ctx.restore();

    // Overhead light, and a second, smaller one behind.
    // (The very top and bottom rows are one flat colour each: every direction
    // near straight up or down lands there, and a pattern would turn to noise.)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H * 0.07);
    ctx.fillRect(W * 0.06, 0, W * 0.5, H * 0.16);
    ctx.fillRect(W * 0.7, 0, W * 0.2, H * 0.12);
    // Cards between the covers: one white, two black.
    for (let k = 0; k < tiles; k += 1) {
      ctx.fillStyle = k === 0 ? "#ffffff" : "#000000";
      ctx.fillRect(k * tile - tile * 0.05, H * 0.16, tile * 0.1, H * 0.66);
    }
    // The floor takes the cover's own colour.
    ctx.fillStyle = projects[index].tone;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(0, H * 0.86, W, H * 0.14);
    ctx.globalAlpha = 1;
    texture.needsUpdate = true;
  };

  let roomA = makeRoom();
  let roomB = makeRoom();
  paintRoom(roomA, 0);
  paintRoom(roomB, 0);

  /* ---------- the stone ---------- */
  const geometry = brilliantGeometry();
  const gemUniforms = {
    uBack: { value: null },
    uFront: { value: null },
    uEnvA: { value: roomA.texture },
    uEnvB: { value: roomB.texture },
    uEnvMix: { value: 0 },
    uIor: { value: 2.3 },
    uDispersion: { value: 0.16 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uThick: { value: new THREE.Vector2(0.1, 0.1) },
    uLights: {
      value: [
        new THREE.Vector3(0.25, 0.85, 0.46).normalize(),
        new THREE.Vector3(-0.62, 0.5, 0.6).normalize(),
        new THREE.Vector3(0.7, 0.15, 0.7).normalize(),
      ],
    },
  };
  const gem = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      vertexShader: GEM_VERTEX,
      fragmentShader: GEM_FRAGMENT,
      uniforms: gemUniforms,
      // Not see-through, but marked so to be drawn in order after its shadow.
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  gem.renderOrder = 4;
  scene.add(gem);

  const normalMaterial = (side) =>
    new THREE.ShaderMaterial({ vertexShader: NORMAL_VERTEX, fragmentShader: NORMAL_FRAGMENT, side });
  const backMaterial = normalMaterial(THREE.BackSide);
  const frontMaterial = normalMaterial(THREE.FrontSide);
  const normalGem = new THREE.Mesh(geometry, backMaterial);
  normalGem.matrixAutoUpdate = false;
  normalScene.add(normalGem);
  const target = () =>
    new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, samples: 4 });
  const backTarget = target();
  const frontTarget = target();
  gemUniforms.uBack.value = backTarget.texture;
  gemUniforms.uFront.value = frontTarget.texture;

  const gemShadow = flat(
    SHADOW_FRAGMENT,
    {
      uSize: { value: new THREE.Vector2(1, 1) },
      uBox: { value: new THREE.Vector2(1, 1) },
      uRadius: { value: 1 },
      uBlur: { value: 1 },
      uAlpha: { value: 0.24 },
      uColor: { value: new THREE.Color("#1a1e33") },
    },
    2
  );

  const FLECKS = 34;
  const seeds = new Float32Array(FLECKS * 4);
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < FLECKS; i += 1) {
    // Keep them below and to the right of the stone, where its light would
    // land and where there is no copy to cover.
    seeds[i * 4] = -1.9 + random() * 2.5;
    seeds[i * 4 + 1] = random();
    seeds[i * 4 + 2] = (random() > 0.5 ? 1 : -1) * (0.05 + random() * 0.09);
    seeds[i * 4 + 3] = random();
  }
  const fleckGeometry = new THREE.InstancedBufferGeometry();
  fleckGeometry.index = unit.index;
  fleckGeometry.setAttribute("position", unit.attributes.position);
  fleckGeometry.setAttribute("uv", unit.attributes.uv);
  fleckGeometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
  fleckGeometry.instanceCount = FLECKS;
  const fleckUniforms = {
    uCentre: { value: new THREE.Vector2() },
    uRadius: { value: 100 },
    uSpin: { value: 0 },
    uAlpha: { value: 0 },
    uSquash: { value: 0.78 },
  };
  const flecks = new THREE.Mesh(
    fleckGeometry,
    new THREE.ShaderMaterial({
      vertexShader: FLECK_VERTEX,
      fragmentShader: FLECK_FRAGMENT,
      uniforms: fleckUniforms,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  flecks.frustumCulled = false;
  flecks.renderOrder = 3;
  scene.add(flecks);

  /* ---------- which project is showing ---------- */
  let shown = 0; // what the room currently shows
  let next = 0; // what a running change is heading to
  let wanted = 0; // what the stone points at
  let change = 1; // progress of the running change, 1 = settled

  const covers = [...root.querySelectorAll("[data-cover-img]")];
  const pending = [];
  covers.forEach((el, i) => {
    const use = () => {
      if (!el.naturalWidth) return;
      images[i] = el;
      if (i === shown) paintRoom(roomA, i);
      if (i === next && change < 1) paintRoom(roomB, i);
    };
    if (el.complete) use();
    else {
      el.addEventListener("load", use);
      pending.push(() => el.removeEventListener("load", use));
    }
  });

  /* ---------- turning the stone ---------- */
  const STEP = TAU / count;
  const AUTO = reducedMotion ? 0 : STEP / 6;
  let spin = 0;
  let velocity = AUTO;
  let seek = null;
  let hold = 0;
  let dragging = false;
  let hovering = false;
  let lastX = 0;
  let lastTime = 0;
  const pointer = new THREE.Vector2();
  const drift = new THREE.Vector2();
  const state = { x: 0, y: 0, r: 100, placed: false };
  let width = 1;
  let height = 1;

  const indexAt = (angle) => ((Math.round(angle / STEP) % count) + count) % count;

  const onDown = (event) => {
    dragging = true;
    seek = null;
    lastX = event.clientX;
    lastTime = performance.now();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    root.classList.add("is-turning");
  };
  const onDrag = (event) => {
    if (!dragging) return;
    const now = performance.now();
    const turned = (event.clientX - lastX) / Math.max(60, state.r);
    spin += turned;
    velocity = mix(velocity, turned / Math.max(0.008, (now - lastTime) / 1000), 0.5);
    lastX = event.clientX;
    lastTime = now;
  };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    hold = 1.2;
    root.classList.remove("is-turning");
  };
  const onMove = (event) => {
    pointer.set((event.clientX / width) * 2 - 1, (event.clientY / height) * 2 - 1);
  };
  const onEnter = () => (hovering = true);
  const onLeave = () => (hovering = false);

  slots.hero.addEventListener("pointerdown", onDown);
  slots.cta.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onDrag);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("pointermove", onMove, { passive: true });
  stage?.addEventListener("pointerenter", onEnter);
  stage?.addEventListener("pointerleave", onLeave);

  /* ---------- layout ---------- */
  const measure = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    renderer.setSize(width, height, false);
    const distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.aspect = width / height;
    camera.near = distance * 0.2;
    camera.far = distance * 3;
    camera.position.set(0, 0, distance);
    camera.updateProjectionMatrix();
    const buffer = renderer.getDrawingBufferSize(new THREE.Vector2());
    backTarget.setSize(buffer.x, buffer.y);
    frontTarget.setSize(buffer.x, buffer.y);
    gemUniforms.uRes.value.copy(buffer);
  };

  const place = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - width / 2, y: height / 2 - (r.top + r.height / 2), w: r.width, h: r.height, top: r.top };
  };

  const tilt = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const lean = new THREE.Euler();
  const Y = new THREE.Vector3(0, 1, 0);
  const timer = new THREE.Timer();
  let running = true;
  let frame = 0;
  let docked = -1;
  let lastLean = ["", ""];

  const render = () => {
    if (!running) return;
    frame = requestAnimationFrame(render);
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const time = timer.getElapsed();
    drift.lerp(pointer, damp(dt, 3));

    /* turning */
    if (seek !== null) {
      spin += (seek - spin) * damp(dt, 7);
      velocity = 0;
      if (Math.abs(seek - spin) < 0.002) {
        spin = seek;
        seek = null;
        hold = 2.5;
      }
    } else if (!dragging) {
      hold = Math.max(0, hold - dt);
      const cruise = hold > 0 || hovering ? 0 : AUTO;
      velocity = mix(velocity, cruise, damp(dt, hold > 0 ? 3 : 1.4));
      spin += velocity * dt;
    }
    const pointed = indexAt(spin);
    if (pointed !== wanted) {
      wanted = pointed;
      onSelect?.(wanted);
    }

    /* changing project: the room is repainted and cross-faded */
    if (change >= 1 && wanted !== shown) {
      next = wanted;
      change = 0;
      paintRoom(roomB, next);
    }
    if (change < 1) {
      change = Math.min(1, change + dt / (reducedMotion ? 0.01 : 0.75));
      gemUniforms.uEnvMix.value = smooth(change);
      if (change >= 1) {
        shown = next;
        [roomA, roomB] = [roomB, roomA];
        gemUniforms.uEnvA.value = roomA.texture;
        gemUniforms.uEnvB.value = roomB.texture;
        gemUniforms.uEnvMix.value = 0;
      }
    }

    /* the cover leans a little towards the pointer */
    const leanX = (drift.x * 3).toFixed(2);
    const leanY = (-drift.y * 2).toFixed(2);
    if (leanX !== lastLean[0] || leanY !== lastLean[1]) {
      lastLean = [leanX, leanY];
      slots.cover.style.setProperty("--lean-x", `${leanX}deg`);
      slots.cover.style.setProperty("--lean-y", `${leanY}deg`);
    }

    /* the stone moves between the hero, the logo and the closing section */
    const hero = place(slots.hero);
    const logo = place(slots.logo);
    const cta = place(slots.cta);
    const inHero = 1 - smooth(clamp((window.scrollY - height * 0.06) / (height * 0.5)));
    const inCta = smooth(clamp((height * 0.96 - cta.top) / (height * 0.55)));
    let tx = mix(logo.x, hero.x, inHero);
    let ty = mix(logo.y, hero.y, inHero);
    let tr = mix(logo.w / 2, hero.w / 2, inHero);
    tx = mix(tx, cta.x, inCta);
    ty = mix(ty, cta.y, inCta);
    tr = mix(tr, cta.w / 2, inCta);
    if (!state.placed) {
      Object.assign(state, { x: tx, y: ty, r: tr, placed: true });
    } else {
      const k = damp(dt, 16);
      state.x += (tx - state.x) * k;
      state.y += (ty - state.y) * k;
      state.r += (tr - state.r) * k;
    }
    const amount = 1 - Math.max(inHero, inCta);
    if (Math.abs(amount - docked) > 0.01) {
      docked = amount;
      root.style.setProperty("--docked", amount.toFixed(3));
    }

    const big = smooth(clamp((state.r - 30) / 70));
    const bob = reducedMotion ? 0 : Math.sin(time * 0.9) * state.r * 0.025 * big;
    gem.position.set(state.x, state.y + bob, 0);
    gem.scale.setScalar(state.r);
    lean.set(0.86 + drift.y * 0.1 + Math.sin(time * 0.5) * 0.03, 0, -0.16 + drift.x * 0.08);
    tilt.setFromEuler(lean);
    turn.setFromAxisAngle(Y, spin + time * (reducedMotion ? 0 : 0.05));
    gem.quaternion.copy(tilt).multiply(turn);
    gem.updateMatrixWorld();
    normalGem.matrix.copy(gem.matrixWorld);
    normalGem.matrixWorld.copy(gem.matrixWorld);
    gemUniforms.uThick.value.set((state.r * 1.05) / width, (state.r * 1.05) / height);

    // The stone's shadow, and the light it throws: below it on a wide screen,
    // out to the side on a narrow one, where the copy sits underneath.
    const narrow = width < 900;
    const sx = state.x + state.r * (narrow ? 0.5 : 0.34);
    const sy = state.y - state.r * (narrow ? 0.4 : 0.62);
    const reach = state.r * 4.2;
    gemShadow.position.set(sx, sy, 0);
    gemShadow.scale.set(reach, reach, 1);
    gemShadow.material.uniforms.uSize.value.set(reach, reach);
    gemShadow.material.uniforms.uBox.value.set(state.r * 1.5, state.r * 1.0);
    gemShadow.material.uniforms.uRadius.value = state.r * 0.5;
    gemShadow.material.uniforms.uBlur.value = state.r * 0.7;
    gemShadow.material.uniforms.uAlpha.value = 0.26 * big;
    fleckUniforms.uCentre.value.set(sx + (narrow ? state.r * 0.7 : 0), sy + (narrow ? state.r * 0.5 : 0));
    fleckUniforms.uSquash.value = narrow ? 0.4 : 0.78;
    fleckUniforms.uRadius.value = state.r;
    fleckUniforms.uSpin.value = spin + time * 0.05;
    fleckUniforms.uAlpha.value = 0.62 * big;

    normalGem.material = backMaterial;
    renderer.setRenderTarget(backTarget);
    renderer.clear();
    renderer.render(normalScene, camera);
    normalGem.material = frontMaterial;
    renderer.setRenderTarget(frontTarget);
    renderer.clear();
    renderer.render(normalScene, camera);
    renderer.setRenderTarget(null);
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

  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", onVisibility);
  measure();
  render();
  onReady?.();

  return {
    /** Turn the stone one project forwards or back. */
    step(direction) {
      const from = seek ?? Math.round(spin / STEP) * STEP;
      seek = from + direction * STEP;
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", onVisibility);
      slots.hero.removeEventListener("pointerdown", onDown);
      slots.cta.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onDrag);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("pointermove", onMove);
      stage?.removeEventListener("pointerenter", onEnter);
      stage?.removeEventListener("pointerleave", onLeave);
      scene.traverse((o) => o.material?.dispose());
      [geometry, unit, fleckGeometry, backMaterial, frontMaterial, backTarget, frontTarget].forEach((o) => o.dispose());
      pending.forEach((off) => off());
      roomA.texture.dispose();
      roomB.texture.dispose();
      renderer.dispose();
    },
  };
}
