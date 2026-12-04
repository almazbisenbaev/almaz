import * as THREE from "three";
import { brilliantGeometry, GEM_VERTEX, NORMAL_FRAGMENT, NORMAL_VERTEX } from "./gem";
import { CAUSTIC_FRAGMENT, FLARE_FRAGMENT, FLARE_VERTEX, GEM_FRAGMENT, LIGHTS, QUAD_VERTEX, SHADOW_FRAGMENT } from "./effects";
import { paintStudio } from "./studio";

/**
 * The diamond in the bottom-right corner of the footer ("Almaz" means diamond).
 *
 * It waits out of sight below the footer's bottom edge. Once its spot is well
 * into view it rises into place, still spinning from the climb, and settles
 * into a slow turn of its own. When the footer has left the screen it drops
 * back out of sight, ready to rise again next time.
 *
 * The canvas reaches from a little above the spot down past the bottom of the
 * footer, which clips it, so the stone comes up out of the footer's edge. It
 * is laid out in CSS pixels: one world unit is one pixel at z = 0, and the
 * camera looks straight at the canvas's middle.
 */

const TAU = Math.PI * 2;
const FOV = 26;
/** How long the rise takes, in seconds. */
const RISE = 1.9;
/** The resting turn, in radians per second. */
const TURN = 0.42;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) ** 3;
// Overshoots a touch and settles back, like something light coming to rest.
const easeOutBack = (t) => 1 + 1.8 * (t - 1) ** 3 + 0.8 * (t - 1) ** 2;

export function createDiamond({ canvas, spot, reducedMotion }) {
  const footer = spot.closest("footer") ?? spot.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const normalScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 10000);
  const unit = new THREE.PlaneGeometry(1, 1);
  const overlay = (vertexShader, fragmentShader, uniforms, order, geometry = unit) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false })
    );
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };

  /* ---------- what the stone reflects ---------- */
  const roomCanvas = document.createElement("canvas");
  roomCanvas.width = 1024;
  roomCanvas.height = 512;
  paintStudio(roomCanvas.getContext("2d"), 1024, 512);
  const room = new THREE.CanvasTexture(roomCanvas);
  room.colorSpace = THREE.SRGBColorSpace;
  room.wrapS = THREE.RepeatWrapping;
  room.minFilter = THREE.LinearFilter;
  room.generateMipmaps = false;

  /* ---------- the stone ---------- */
  const geometry = brilliantGeometry();
  const gemUniforms = {
    uBack: { value: null },
    uFront: { value: null },
    uEnv: { value: room },
    uIor: { value: 2.42 },
    uDispersion: { value: 0.22 },
    uClarity: { value: 0.92 },
    uSheen: { value: 0.1 },
    uFade: { value: 1 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uThick: { value: new THREE.Vector2(0.1, 0.1) },
  };
  const gem = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      vertexShader: GEM_VERTEX,
      fragmentShader: GEM_FRAGMENT,
      uniforms: gemUniforms,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  gem.renderOrder = 4;
  scene.add(gem);

  const normalMaterial = (side) => new THREE.ShaderMaterial({ vertexShader: NORMAL_VERTEX, fragmentShader: NORMAL_FRAGMENT, side });
  const backMaterial = normalMaterial(THREE.BackSide);
  const frontMaterial = normalMaterial(THREE.FrontSide);
  const normalGem = new THREE.Mesh(geometry, backMaterial);
  normalGem.matrixAutoUpdate = false;
  normalScene.add(normalGem);
  // The normals only steer the refraction, so CSS-pixel resolution is plenty.
  const target = () => new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, samples: 4 });
  const backTarget = target();
  const frontTarget = target();
  gemUniforms.uBack.value = backTarget.texture;
  gemUniforms.uFront.value = frontTarget.texture;

  /* ---------- the crown's facets, for the sparkles ---------- */
  // The geometry is a fan per facet, each triangle starting at the facet's
  // centre, so consecutive triangles that share a first point are one facet.
  const facets = [];
  {
    const p = geometry.attributes.position.array;
    const n = geometry.attributes.normal.array;
    let last = "";
    for (let i = 0; i < p.length; i += 9) {
      const key = `${p[i].toFixed(4)},${p[i + 1].toFixed(4)},${p[i + 2].toFixed(4)}`;
      if (key === last) continue;
      last = key;
      // Only the crown faces the lights; the pavilion's flashes come through it.
      if (n[i + 1] > 0.15) facets.push({ c: new THREE.Vector3(p[i], p[i + 1], p[i + 2]), n: new THREE.Vector3(n[i], n[i + 1], n[i + 2]) });
    }
  }
  const lightDirs = LIGHTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));

  /* ---------- its light on the page ---------- */
  const shadow = overlay(QUAD_VERTEX, SHADOW_FRAGMENT, { uAlpha: { value: 0 }, uColor: { value: new THREE.Color("#3a2c20") } }, 1);
  const causticUniforms = { uSpin: { value: 0 }, uAlpha: { value: 0 }, uDark: { value: 0 } };
  const caustic = overlay(QUAD_VERTEX, CAUSTIC_FRAGMENT, causticUniforms, 2);

  const FLARES = 4;
  const flareCentre = new THREE.InstancedBufferAttribute(new Float32Array(FLARES * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const flareSize = new THREE.InstancedBufferAttribute(new Float32Array(FLARES), 1).setUsage(THREE.DynamicDrawUsage);
  const flareStrength = new THREE.InstancedBufferAttribute(new Float32Array(FLARES), 1).setUsage(THREE.DynamicDrawUsage);
  const flareGeometry = new THREE.InstancedBufferGeometry();
  flareGeometry.index = unit.index;
  flareGeometry.setAttribute("position", unit.attributes.position);
  flareGeometry.setAttribute("uv", unit.attributes.uv);
  flareGeometry.setAttribute("aCentre", flareCentre);
  flareGeometry.setAttribute("aSize", flareSize);
  flareGeometry.setAttribute("aStrength", flareStrength);
  flareGeometry.instanceCount = 0;
  overlay(FLARE_VERTEX, FLARE_FRAGMENT, { uTwist: { value: 0.26 } }, 5, flareGeometry);

  /* ---------- size ---------- */
  // r: the stone's radius; rest and start: the height of its centre when in
  // place and while waiting below the footer, both in world units.
  const place = { r: 0, rest: 0, start: 0 };
  const bufferSize = new THREE.Vector2();
  const layout = () => {
    const box = spot.getBoundingClientRect();
    const edge = footer.getBoundingClientRect();
    const d = box.width;
    if (!d) return;
    const pad = d * 0.45;
    const w = Math.ceil(d + pad * 2);
    const h = Math.ceil(Math.max(d + pad * 2, edge.bottom - box.top + pad));
    Object.assign(canvas.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${w}px`, height: `${h}px` });
    renderer.setSize(w, h, false);
    const distance = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.aspect = w / h;
    camera.near = distance * 0.2;
    camera.far = distance * 3;
    camera.position.set(0, 0, distance);
    camera.updateProjectionMatrix();
    backTarget.setSize(w, h);
    frontTarget.setSize(w, h);
    renderer.getDrawingBufferSize(bufferSize);
    gemUniforms.uRes.value.copy(bufferSize);
    place.r = (d / 2) * 0.86;
    place.rest = h / 2 - (pad + d / 2);
    place.start = -h / 2 - place.r * 2.2;
    gemUniforms.uThick.value.set((place.r * 1.05) / w, (place.r * 1.05) / h);
    wake();
  };

  /* ---------- the rise ---------- */
  let visible = false;
  let risen = -1; // when the rise began, or -1 while waiting below
  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (entry.intersectionRatio >= 0.4 && risen < 0) risen = performance.now() / 1000;
      // Gone from the screen: back below the edge, to rise again next time.
      if (!entry.isIntersecting) risen = -1;
      if (visible) wake();
    },
    { threshold: [0, 0.4] }
  );
  io.observe(spot);
  const ro = new ResizeObserver(layout);
  ro.observe(footer);

  /* ---------- loop ---------- */
  const tilt = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const lean = new THREE.Euler();
  const Y = new THREE.Vector3(0, 1, 0);
  const world = new THREE.Vector3();
  const facetNormal = new THREE.Vector3();
  const toFacet = new THREE.Vector3();
  const mirror = new THREE.Vector3();
  const sparks = [];
  let spin = 0.6;
  let running = false;
  let disposed = false;
  let frame = 0;
  let last = 0;
  let time = 0;
  let drawn = false;

  const clear = () => {
    if (drawn) {
      renderer.setRenderTarget(null);
      renderer.clear();
    }
    drawn = false;
  };

  const render = () => {
    frame = 0;
    if (!running) return;
    const now = performance.now() / 1000;
    const dt = Math.min(now - last, 0.05);
    last = now;
    time += dt;

    // Waiting below the edge: nothing to draw until the footer comes up.
    if (risen < 0 || !place.r) {
      clear();
      running = false;
      return;
    }

    // p runs 0 to 1 over the rise. With reduced motion it is in place at
    // once and fades in instead.
    const p = reducedMotion ? 1 : clamp((now - risen) / RISE);
    const fade = reducedMotion ? clamp((now - risen) / 0.6) : 1;
    const e = easeOut(p);
    if (!reducedMotion) spin += TURN * dt;
    // It comes up spinning fast, a turn and a bit, and slows into its own pace.
    const turning = spin - (1 - e) * TAU * 1.15;
    const r = place.r * (0.84 + 0.16 * e);
    const y = mix(place.start, place.rest, easeOutBack(p));
    const bob = reducedMotion ? 0 : Math.sin(time * 0.9) * place.r * 0.025 * e;

    gem.position.set(0, y + bob, 0);
    gem.scale.setScalar(r);
    // Side-on while it climbs, so the bright pavilion leads; tipped back to show the crown once in place.
    lean.set(0.86 - (1 - e) * 0.45 + (reducedMotion ? 0 : Math.sin(time * 0.5) * 0.03), 0, -0.16);
    tilt.setFromEuler(lean);
    turn.setFromAxisAngle(Y, turning);
    gem.quaternion.copy(tilt).multiply(turn);
    gem.updateMatrixWorld();
    normalGem.matrix.copy(gem.matrixWorld);
    normalGem.matrixWorld.copy(gem.matrixWorld);
    gemUniforms.uFade.value = fade;

    // The shadow and the light on the page arrive as it lands.
    const land = smooth(clamp((p - 0.55) / 0.45)) * fade;
    const sx = r * 0.3;
    const sy = place.rest - r * 0.78;
    shadow.position.set(sx, sy, 0);
    shadow.scale.set(r * 2.6, r * 1.3, 1);
    shadow.material.uniforms.uAlpha.value = 0.2 * land;
    caustic.position.set(sx, sy, 0);
    caustic.scale.set(r * 2.7, r * 1.75, 1);
    causticUniforms.uSpin.value = -turning;
    causticUniforms.uAlpha.value = 0.5 * land;

    /* sparkles: the crown facets that mirror a light straight at the visitor */
    sparks.length = 0;
    facets.forEach((facet) => {
      world.copy(facet.c).applyMatrix4(gem.matrixWorld);
      facetNormal.copy(facet.n).applyQuaternion(gem.quaternion);
      toFacet.subVectors(world, camera.position).normalize();
      mirror.copy(toFacet).addScaledVector(facetNormal, -2 * toFacet.dot(facetNormal));
      let s = 0;
      lightDirs.forEach((light) => {
        s += Math.max(0, mirror.dot(light)) ** 150;
      });
      if (s > 0.06) sparks.push({ s: Math.min(1, s), x: world.x, y: world.y, z: world.z });
    });
    sparks.sort((a, b) => b.s - a.s);
    const count = Math.min(FLARES, sparks.length);
    for (let i = 0; i < count; i += 1) {
      const spark = sparks[i];
      flareCentre.setXYZ(i, spark.x, spark.y, spark.z);
      flareSize.setX(i, r * (0.7 + 0.9 * spark.s));
      flareStrength.setX(i, Math.min(1, spark.s * 1.6) * (i === 0 ? 1 : 0.7) * fade);
    }
    flareGeometry.instanceCount = count;
    flareCentre.needsUpdate = true;
    flareSize.needsUpdate = true;
    flareStrength.needsUpdate = true;

    renderer.setRenderTarget(backTarget);
    renderer.clear();
    normalGem.material = backMaterial;
    renderer.render(normalScene, camera);
    renderer.setRenderTarget(frontTarget);
    renderer.clear();
    normalGem.material = frontMaterial;
    renderer.render(normalScene, camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(scene, camera);
    drawn = true;

    // With reduced motion there is nothing to animate once it has faded in.
    if (!visible || (reducedMotion && fade >= 1)) {
      running = false;
      return;
    }
    frame = requestAnimationFrame(render);
  };

  function wake() {
    if (running || disposed || document.hidden) return;
    running = true;
    last = performance.now() / 1000;
    if (!frame) frame = requestAnimationFrame(render);
  }
  const sleep = () => {
    running = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  const onVisibility = () => (document.hidden ? sleep() : wake());
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", layout);
  layout();

  return {
    dispose() {
      disposed = true;
      sleep();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", layout);
      scene.traverse((o) => o.material?.dispose());
      [geometry, unit, flareGeometry, backMaterial, frontMaterial, backTarget, frontTarget, room].forEach((o) => o.dispose());
      renderer.dispose();
    },
  };
}
