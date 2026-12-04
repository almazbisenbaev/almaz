/**
 * Concept F — Pop-Up.
 *
 * A paper pop-up book. The leaves are rigid boards hinged on the spine, and
 * every pop-up is a "V-fold": one sheet creased down its middle, each half
 * glued to a page along a line that leaves the spine at an angle. Nothing is
 * keyframed. The only input is how far each spread is open, and the folds are
 * solved from that, so the paper does what paper would do, whether a page is
 * turned by a button or dragged by hand.
 */
import * as THREE from "three";
import { textureUrl } from "../_shared/noise.glsl";
import { PAGE, SPREADS, grain, paintCover, paintPage, paintPlain } from "./art";

const UNIT = 100; // drawing units per scene unit
const PPU = 2.56; // texture pixels per drawing unit
const W = PAGE.w / UNIT;
const D = PAGE.d / UNIT;
const T = 0.024; // a leaf's thickness
const COUNT = SPREADS.length;
const RAD = Math.PI / 180;
const FOV = 28;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;

function sheet(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * PPU);
  canvas.height = Math.round(height * PPU);
  const ctx = canvas.getContext("2d");
  ctx.scale(PPU, PPU);
  return { canvas, ctx };
}

/** A leaf seen from above: square at the spine, rounded at the outer corners. */
function leafShape() {
  const r = 0.17;
  const shape = new THREE.Shape();
  shape.moveTo(0, -D / 2);
  shape.lineTo(W - r, -D / 2);
  shape.quadraticCurveTo(W, -D / 2, W, -D / 2 + r);
  shape.lineTo(W, D / 2 - r);
  shape.quadraticCurveTo(W, D / 2, W - r, D / 2);
  shape.lineTo(0, D / 2);
  shape.closePath();
  return shape;
}

/** One face of a leaf. The back face reads the right way round once the leaf is turned over. */
function faceGeometry(shape, back) {
  const geometry = new THREE.ShapeGeometry(shape, 10);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i) / W;
    const y = position.getY(i) / D + 0.5;
    uv.setXY(i, back ? 1 - x : x, back ? 1 - y : y);
  }
  geometry.rotateX(back ? Math.PI / 2 : -Math.PI / 2);
  return geometry;
}

/** Half of a folded piece, flat in its own plane with the crease on the y axis. */
function halfGeometry(x0, x1, height, u0, u1) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([x0, 0, 0, x1, 0, 0, x1, height, 0, x0, height, 0], 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute([u0, 0, u1, 0, u1, 1, u0, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}

export function createPopUp({ canvas, root, projects, fonts, reducedMotion, onTurn, onReady }) {
  const stage = root.querySelector("[data-stage]");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);
  const disposables = [];
  const keep = (thing) => {
    disposables.push(thing);
    return thing;
  };

  /* ---------- light ---------- */
  // Low enough in front that the standing pieces are as bright as the pages.
  scene.add(new THREE.HemisphereLight("#ffffff", "#d5dcff", 1.55));
  const sun = new THREE.DirectionalLight("#fff4e2", 2.3);
  sun.position.set(-4.6, 7.2, 6.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: 1, far: 24 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.022;
  sun.shadow.radius = 3;
  scene.add(sun);

  // The table is the page itself; only the shadow that falls on it is drawn.
  const table = new THREE.Mesh(keep(new THREE.PlaneGeometry(40, 40)), keep(new THREE.ShadowMaterial({ color: "#0a1040", opacity: 0.3 })));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -T * 0.55;
  table.receiveShadow = true;
  scene.add(table);

  /* ---------- what the painters need ---------- */
  const env = {
    display: fonts.display,
    sans: fonts.sans,
    projects,
    covers: [],
    project: 0,
    blend: { from: 0, to: 0, t: 1 },
  };

  const pageTexture = (paint) => {
    const s = sheet(PAGE.w, PAGE.d);
    paint(s.ctx);
    grain(s.ctx, s.canvas);
    const texture = keep(new THREE.CanvasTexture(s.canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };

  /* ---------- the leaves ---------- */
  // Leaf 0 is the front cover and leaf COUNT the back one. Spread j lies on the
  // back of leaf j and the front of leaf j + 1.
  const shape = leafShape();
  const bodyGeometry = keep(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 10 }));
  bodyGeometry.rotateX(-Math.PI / 2);
  bodyGeometry.translate(0, -T / 2, 0);
  const frontGeometry = keep(faceGeometry(shape, false));
  const backGeometry = keep(faceGeometry(shape, true));
  const cardEdge = keep(new THREE.MeshLambertMaterial({ color: "#e6dcc7" }));
  const coverEdge = keep(new THREE.MeshLambertMaterial({ color: "#c9412b" }));

  const leaves = [];
  for (let i = 0; i <= COUNT; i += 1) {
    const group = new THREE.Group();
    const cover = i === 0 || i === COUNT;
    const body = new THREE.Mesh(bodyGeometry, cover ? coverEdge : cardEdge);
    body.castShadow = true;
    const front = new THREE.Mesh(
      frontGeometry,
      keep(new THREE.MeshLambertMaterial({ map: pageTexture((ctx) => (i === 0 ? paintCover(ctx, env) : paintPage(ctx, i - 1, 1, env))) }))
    );
    front.position.y = T / 2 + 0.0012;
    front.receiveShadow = true;
    const back = new THREE.Mesh(
      backGeometry,
      keep(new THREE.MeshLambertMaterial({ map: pageTexture((ctx) => (i === COUNT ? paintPlain(ctx) : paintPage(ctx, i, -1, env))) }))
    );
    back.position.y = -T / 2 - 0.0012;
    back.receiveShadow = true;
    group.add(body, front, back);
    scene.add(group);
    leaves.push(group);
  }

  /* ---------- the pop-ups ---------- */
  const live = [];
  const spreads = SPREADS.map((spread) => {
    const group = new THREE.Group();
    scene.add(group);
    const pieces = spread.pieces.map((def) => {
      const w = def.half * 2;
      const h = def.height;
      const colour = sheet(w, h);
      const mask = sheet(w, h);
      const map = keep(new THREE.CanvasTexture(colour.canvas));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = anisotropy;
      const alphaMap = keep(new THREE.CanvasTexture(mask.canvas));
      alphaMap.anisotropy = anisotropy;

      const paintArt = () => {
        colour.ctx.fillStyle = def.base;
        colour.ctx.fillRect(0, 0, w, h);
        colour.ctx.save();
        def.art(colour.ctx, w, h, env);
        colour.ctx.restore();
        grain(colour.ctx, colour.canvas);
        map.needsUpdate = true;
      };
      mask.ctx.fillStyle = "#000";
      mask.ctx.fillRect(0, 0, w, h);
      mask.ctx.fillStyle = "#fff";
      mask.ctx.strokeStyle = "#fff";
      def.cut(mask.ctx, w, h, env);
      paintArt();

      // The outline is in its own texture, so the print never fringes at the cut.
      const material = keep(
        new THREE.MeshLambertMaterial({ map, alphaMap, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide })
      );
      const left = new THREE.Mesh(keep(halfGeometry(-def.half / UNIT, 0, h / UNIT, 0, 0.5)), material);
      const right = new THREE.Mesh(keep(halfGeometry(0, def.half / UNIT, h / UNIT, 0.5, 1)), material);
      [left, right].forEach((mesh) => {
        mesh.matrixAutoUpdate = false;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      });
      const piece = {
        left,
        right,
        paintArt,
        z: def.z / UNIT,
        beta: def.beta * RAD,
        gamma: (def.gamma ?? 90) * RAD,
      };
      if (def.live) live.push(piece);
      return piece;
    });
    return { group, pieces };
  });

  /**
   * Solve one V-fold for a spread opened to `2 * half`.
   *
   * In the spread's own frame the spine is the z axis and the two pages lean
   * away from the y axis by `half` each. The crease stays in the plane between
   * them, at an angle `alpha` from the spine, and the paper cannot stretch: the
   * crease keeps its angle `gamma` to the glued edge. That one condition is
   *   cos(alpha) cos(beta) + sin(alpha) sin(beta) cos(half) = cos(gamma).
   */
  const crease = new THREE.Vector3();
  const edge = new THREE.Vector3();
  const across = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const fold = (piece, half) => {
    const a = Math.cos(piece.beta);
    const b = Math.sin(piece.beta) * Math.cos(half);
    const alpha = Math.atan2(b, a) + Math.acos(clamp(Math.cos(piece.gamma) / Math.hypot(a, b), -1, 1));
    // The glued edges run away from the reader, so the pieces fold down towards them.
    crease.set(0, Math.sin(alpha), -Math.cos(alpha));
    edge.set(Math.sin(piece.beta) * Math.sin(half), Math.sin(piece.beta) * Math.cos(half), -Math.cos(piece.beta));
    across.copy(edge).addScaledVector(crease, -edge.dot(crease)).normalize();
    normal.crossVectors(across, crease);
    piece.right.matrix.makeBasis(across, crease, normal).setPosition(0, 0, piece.z);
    // The left half is the mirror image.
    across.set(across.x, -across.y, -across.z);
    normal.crossVectors(across, crease);
    piece.left.matrix.makeBasis(across, crease, normal).setPosition(0, 0, piece.z);
  };

  /* ---------- where the book is ---------- */
  // `page` is the spread that is open: -1 is the closed book, 1.5 is halfway
  // through turning from the second spread to the third.
  let page = reducedMotion ? 0 : -1;
  let target = 0;
  let tween = null;
  const leafAngle = (i) => (i >= COUNT ? 0 : Math.PI * clamp(page - (i - 1)));
  const leafHeight = (i, angle) => lerp((COUNT - i) * T, i * T, angle / Math.PI);

  const layout = () => {
    leaves.forEach((leaf, i) => {
      const angle = leafAngle(i);
      leaf.rotation.z = angle;
      leaf.position.y = leafHeight(i, angle);
    });
    spreads.forEach((spread, j) => {
      const left = leafAngle(j);
      const right = leafAngle(j + 1);
      const open = left - right;
      spread.group.visible = open > 0.035;
      if (!spread.group.visible) return;
      spread.group.rotation.z = (left + right) / 2 - Math.PI / 2;
      spread.group.position.y = Math.max(leafHeight(j, left), leafHeight(j + 1, right)) + T / 2 + 0.004;
      spread.pieces.forEach((piece) => fold(piece, open / 2));
    });
  };

  /* ---------- camera ---------- */
  const TARGET = new THREE.Vector3(0, 0.72, 0.1);
  const ELEVATION = 38 * RAD;
  const view = { w: 1, h: 1 };
  let distance = 15;
  const corner = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  const drift = new THREE.Vector2();

  const placeCamera = (yaw, pitch) => {
    const e = ELEVATION + pitch;
    eye.set(Math.sin(yaw) * Math.cos(e), Math.sin(e), Math.cos(yaw) * Math.cos(e));
    camera.position.copy(TARGET).addScaledVector(eye, distance);
    camera.lookAt(TARGET);
  };

  // Fit the open book, pop-ups and all, into the stage element.
  const measure = () => {
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
    camera.clearViewOffset();
    const rect = stage.getBoundingClientRect();
    const focal = view.h / 2 / Math.tan((FOV * RAD) / 2);
    const box = { x0: 0, x1: 0, y0: 0, y1: 0 };
    for (let pass = 0; pass < 7; pass += 1) {
      placeCamera(0, 0);
      camera.updateMatrixWorld();
      box.x0 = box.y0 = Infinity;
      box.x1 = box.y1 = -Infinity;
      for (let i = 0; i < 8; i += 1) {
        // The corners of the open book, then the space the tallest pop-ups stand in.
        if (i < 4) corner.set((i & 1 ? 1 : -1) * (W + 0.1), 0, (i & 2 ? 1 : -1) * (D / 2 + 0.1));
        else corner.set((i & 1 ? 1 : -1) * 1.9, 2.5, i & 2 ? -0.4 : -1.75);
        corner.applyMatrix4(camera.matrixWorldInverse);
        const x = (corner.x / -corner.z) * focal;
        const y = (-corner.y / -corner.z) * focal;
        box.x0 = Math.min(box.x0, x);
        box.x1 = Math.max(box.x1, x);
        box.y0 = Math.min(box.y0, y);
        box.y1 = Math.max(box.y1, y);
      }
      distance *= clamp(Math.max((box.x1 - box.x0) / rect.width, (box.y1 - box.y0) / rect.height), 0.4, 2.5);
    }
    camera.setViewOffset(
      view.w,
      view.h,
      (box.x0 + box.x1) / 2 - (rect.left + rect.width / 2 - view.w / 2),
      (box.y0 + box.y1) / 2 - (rect.top + rect.height / 2 - view.h / 2),
      view.w,
      view.h
    );
    heat = 3;
  };

  /* ---------- turning ---------- */
  let heat = 3; // frames still to draw; the book is only rendered when something moved
  let now = performance.now() / 1000;

  const turnTo = (index, { duration, ease = easeInOut } = {}) => {
    const next = clamp(Math.round(index), 0, COUNT - 1);
    if (next !== target) onTurn?.(next);
    target = next;
    if (reducedMotion) {
      page = next;
      tween = null;
    } else {
      tween = { from: page, to: next, start: now, ease, duration: duration ?? Math.min(2.6, 0.5 + 0.7 * Math.abs(next - page)) };
    }
    heat = 3;
  };

  // A page can also be turned by hand.
  let drag = null;
  const onDown = (event) => {
    if (event.button || page < 0) return;
    drag = { id: event.pointerId, x: event.clientX, from: page, moved: false };
  };
  const onDrag = (event) => {
    pointer.set((event.clientX / view.w) * 2 - 1, (event.clientY / view.h) * 2 - 1);
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      drag.moved = true;
      tween = null;
      stage.setPointerCapture(drag.id);
      root.classList.add("is-dragging");
    }
    const base = Math.round(drag.from);
    const span = stage.getBoundingClientRect().width * 0.46;
    page = clamp(drag.from - dx / span, Math.max(0, base - 1), Math.min(COUNT - 1, base + 1));
    const near = Math.round(page);
    if (near !== target) {
      target = near;
      onTurn?.(near);
    }
    heat = 3;
  };
  const onUp = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const { from, moved } = drag;
    drag = null;
    root.classList.remove("is-dragging");
    if (!moved) return;
    const travelled = page - from;
    const to = Math.abs(travelled) > 0.16 ? (travelled > 0 ? Math.ceil(page) : Math.floor(page)) : Math.round(from);
    turnTo(to, { duration: 0.3 + 0.55 * Math.abs(to - page), ease: easeOut });
  };
  stage.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onDrag, { passive: true });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  /* ---------- the project on the paper browser ---------- */
  let blendStart = 0;
  const repaintLive = () => {
    live.forEach((piece) => piece.paintArt());
    heat = 3;
  };
  projects.forEach((project, i) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (i === env.blend.to || i === env.blend.from) repaintLive();
    };
    image.src = textureUrl(project.image, 1080);
    env.covers[i] = image;
  });
  const setProject = (index) => {
    if (index === env.project) return;
    env.blend = { from: env.project, to: index, t: reducedMotion ? 1 : 0 };
    env.project = index;
    blendStart = now;
    repaintLive();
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

    if (tween) {
      const t = clamp((now - tween.start) / tween.duration);
      page = lerp(tween.from, tween.to, tween.ease(t));
      if (t >= 1) tween = null;
      heat = 3;
    }
    if (env.blend.t < 1) {
      env.blend.t = clamp((now - blendStart) / 0.65);
      repaintLive();
    }
    if (!reducedMotion) {
      const before = drift.x + drift.y;
      drift.lerp(pointer, 1 - Math.exp(-dt * 3.5));
      if (Math.abs(drift.x + drift.y - before) > 0.0004) heat = Math.max(heat, 2);
    }
    if (heat <= 0) return;
    heat -= 1;
    layout();
    placeCamera(-drift.x * 0.085, drift.y * 0.04);
    renderer.render(scene, camera);
  };

  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(frame);
    } else if (!running) {
      running = true;
      last = performance.now() / 1000;
      heat = 3;
      tick();
    }
  };
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", onVisibility);

  measure();
  tick();
  onReady?.();
  // The book opens itself once, so the first thing it does is show how it works.
  const opening = reducedMotion
    ? 0
    : setTimeout(() => {
        if (page < 0 && !tween) tween = { from: page, to: target, start: now, ease: easeInOut, duration: 1.7 };
      }, 550);

  return {
    go: (index) => turnTo(index),
    step: (direction) => turnTo(target + direction),
    setProject,
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      clearTimeout(opening);
      stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onDrag);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", onVisibility);
      disposables.forEach((thing) => thing.dispose());
      renderer.dispose();
    },
  };
}
