import * as THREE from "three";
import { textureUrl } from "../_shared/noise.glsl.js";
import { GLYPHS } from "./board";

/**
 * Departures: the whole site on one split-flap board.
 *
 * Every flap is three quads drawn with instancing: the top half, the bottom
 * half, and the leaf that falls from one to the other. The shader works out
 * from the clock where each leaf is, so changing a screen costs nothing per
 * frame: the engine writes "from this card, to that card, starting then" for
 * each flap and the GPU does the rest.
 *
 * Project covers are shown on the same flaps, cut into one tile per flap.
 */

const FOV = 26;
const CELL = { w: 1, h: 1.6, gapX: 0.13, gapY: 0.24 };
const PITCH = { x: CELL.w + CELL.gapX, y: CELL.h + CELL.gapY };
const PAD = { x: 1.15, y: 1.05 };
const ATLAS = { cols: 8, rows: 8 };
const BLANK_IMAGE = 9;
const WIDE = { cols: 46, rows: 15 };
const TALL = { cols: 20, rows: 23 };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Late sun through tall windows, falling across the wall and the board.
const SUNLIGHT = /* glsl */ `
  float sunlight(vec2 p, float t) {
    vec2 q = vec2(p.x + p.y * 0.52 - t * 0.22, p.y);
    float pane = fract(q.x / 15.0);
    float bars = smoothstep(0.05, 0.11, pane) * smoothstep(0.62, 0.52, pane);
    float sash = smoothstep(0.02, 0.05, abs(fract(q.y / 21.0 + 0.3) - 0.5));
    float reach = smoothstep(-34.0, 4.0, p.x * 0.55 + p.y) * smoothstep(52.0, 10.0, p.x * 0.55 + p.y);
    return bars * sash * reach;
  }
`;

const ROUNDED = /* glsl */ `
  float roundedBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }
`;

const FLAP_VERTEX = /* glsl */ `
  attribute float aPart;
  attribute vec2 aCell;
  attribute vec4 aAnim; // from, to, start, steps
  attribute vec4 aTile; // a cover tile: u0, v0, du, dv
  attribute vec3 aTint;
  attribute float aSeed;
  uniform float uTime;
  uniform float uDrum;
  uniform float uStep;
  uniform float uHide;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying vec2 vBoard;
  varying vec4 vTile;
  varying vec3 vTint;
  varying float vPart;
  varying float vNow;
  varying float vNext;
  varying float vShade;
  varying float vGlint;

  void main() {
    float steps = aAnim.w;
    float p = clamp((uTime - aAnim.z) / (uStep * (0.82 + 0.36 * aSeed)), 0.0, steps);
    float k = floor(p);
    float f = p - k;
    float now = k >= steps ? aAnim.y : mod(aAnim.x + k, uDrum);
    float next = k + 1.0 >= steps ? aAnim.y : mod(aAnim.x + k + 1.0, uDrum);
    float fall = f * f; // a leaf speeds up as it drops
    float angle = fall * 3.14159265;

    vec3 pos = vec3(position.xy * uSize, 0.0);
    float shade = 1.0;
    float glint = 0.0;
    if (aPart > 1.5) {
      float y = pos.y;
      pos.y = y * cos(angle);
      pos.z = y * sin(angle) + 0.03;
      shade = 0.58 + 0.42 * abs(cos(angle));
      glint = pow(max(sin(angle * 1.25), 0.0), 6.0) * step(angle, 2.5);
    } else if (aPart < 0.5) {
      shade = mix(0.55, 1.0, smoothstep(0.05, 0.7, fall)); // in the leaf's shadow until it has gone
    } else {
      shade = mix(1.0, 0.6, smoothstep(0.4, 1.0, fall));
    }

    // A cover flap that has come to rest on "no picture" steps out of the way.
    if (k >= steps && abs(aAnim.y - uHide) < 0.5) pos = vec3(0.0);

    vUv = uv;
    vTile = aTile;
    vTint = aTint;
    vPart = aPart;
    vNow = now;
    vNext = next;
    vShade = shade;
    vGlint = glint;
    vBoard = aCell + pos.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vec3(aCell, 0.0) + pos, 1.0);
  }
`;

const FLAP_FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec2 uGrid;
  uniform vec2 uSize;
  uniform float uCovers;
  uniform float uTime;
  uniform vec3 uCard;
  varying vec2 vUv;
  varying vec2 vBoard;
  varying vec4 vTile;
  varying vec3 vTint;
  varying float vPart;
  varying float vNow;
  varying float vNext;
  varying float vShade;
  varying float vGlint;
  ${ROUNDED}
  ${SUNLIGHT}

  vec2 atlas(float index, vec2 uv, vec2 grid) {
    vec2 cell = vec2(mod(index, grid.x), floor(index / grid.x));
    return vec2((cell.x + uv.x) / grid.x, 1.0 - (cell.y + 1.0 - uv.y) / grid.y);
  }

  void main() {
    float index = vPart < 0.5 ? vNext : vNow;
    vec2 uv = vUv;
    if (vPart > 1.5 && !gl_FrontFacing) {
      index = vNext;
      uv.y = 1.0 - uv.y;
    }

    float d = roundedBox((uv - 0.5) * uSize, uSize * 0.5, 0.1);
    float alpha = 1.0 - smoothstep(-fwidth(d), fwidth(d), d);
    if (alpha < 0.01) discard;

    vec3 card = uCard * (0.86 + 0.3 * uv.y);
    vec3 color = card;
    if (uCovers < 0.5) {
      float ink = texture2D(uAtlas, atlas(index, uv, uGrid)).r;
      color = mix(card, vTint, ink);
    } else if (index < 8.5) {
      vec2 inside = clamp(vTile.xy + uv * vTile.zw, 0.004, 0.996);
      color = texture2D(uAtlas, atlas(index, inside, vec2(3.0))).rgb;
    }

    color *= mix(0.4, 1.0, smoothstep(0.0, 0.03, abs(uv.y - 0.5))); // the split between the halves
    color *= vShade;
    color += vGlint * 0.1;
    color *= 0.93 + 0.24 * sunlight(vBoard, uTime);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

const FLAT_VERTEX = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The wall: paint, the sun on it, and the board's shadow.
const WALL_FRAGMENT = /* glsl */ `
  uniform vec2 uHalf;
  uniform float uTime;
  uniform vec3 uShade;
  uniform vec3 uLit;
  varying vec2 vPos;
  ${ROUNDED}
  ${SUNLIGHT}
  void main() {
    float sun = sunlight(vPos, uTime);
    vec3 color = mix(uShade, uLit, sun);
    color *= 1.0 - 0.1 * smoothstep(0.2, 1.6, length(vPos / (uHalf * 2.2)));
    float d = roundedBox(vPos - vec2(1.5, -1.9), uHalf, 0.8);
    float shadow = 1.0 - smoothstep(-0.6, 4.4, d);
    color *= 1.0 - shadow * shadow * mix(0.34, 0.5, sun);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

// The housing the flaps sit in.
const CASE_FRAGMENT = /* glsl */ `
  uniform vec2 uHalf;
  uniform float uTime;
  varying vec2 vPos;
  ${ROUNDED}
  ${SUNLIGHT}
  void main() {
    float d = roundedBox(vPos, uHalf, 0.7);
    float alpha = 1.0 - smoothstep(-fwidth(d), fwidth(d), d);
    if (alpha < 0.01) discard;
    vec3 color = vec3(0.028, 0.03, 0.034);
    color += 0.05 * smoothstep(-0.35, 0.0, d); // a lighter lip round the edge
    color *= 0.9 + 0.5 * sunlight(vPos, uTime);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/** The drum of cards, drawn once into a texture: white glyphs on black. */
function glyphAtlas(fontFamily) {
  const cell = { w: 128, h: 204 };
  const canvas = document.createElement("canvas");
  canvas.width = cell.w * ATLAS.cols;
  canvas.height = cell.h * ATLAS.rows;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 176px ${fontFamily}`;
  const cap = ctx.measureText("H").actualBoundingBoxAscent || 110;

  const line = (points, width = 15) => {
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };

  [...GLYPHS].forEach((glyph, i) => {
    const x = (i % ATLAS.cols) * cell.w;
    const y = Math.floor(i / ATLAS.cols) * cell.h;
    const cx = x + cell.w / 2;
    const cy = y + cell.h / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 2, cell.w - 4, cell.h - 4);
    ctx.clip();
    // The signs a typeface may not carry are drawn by hand so they match.
    if (glyph === "■") ctx.fillRect(cx - 42, cy - 42, 84, 84);
    else if (glyph === "●") {
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
    } else if (glyph === "·") {
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (glyph === "▶") {
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy - 44);
      ctx.lineTo(cx + 40, cy);
      ctx.lineTo(cx - 30, cy + 44);
      ctx.closePath();
      ctx.fill();
    } else if (glyph === "★") {
      ctx.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const r = k % 2 ? 22 : 52;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        ctx.lineTo(cx + Math.cos(a) * r, cy + 4 + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (glyph === "→") {
      line([[cx - 40, cy], [cx + 38, cy]]);
      line([[cx + 8, cy - 32], [cx + 40, cy], [cx + 8, cy + 32]]);
    } else if (glyph === "←") {
      line([[cx + 40, cy], [cx - 38, cy]]);
      line([[cx - 8, cy - 32], [cx - 40, cy], [cx - 8, cy + 32]]);
    } else if (glyph === "↗") {
      line([[cx - 32, cy + 34], [cx + 32, cy - 30]]);
      line([[cx - 12, cy - 32], [cx + 34, cy - 32], [cx + 34, cy + 14]]);
    } else if (glyph === "—") {
      line([[cx - 40, cy], [cx + 40, cy]], 13);
    } else if (glyph !== " ") {
      const wide = ctx.measureText(glyph).width;
      const squeeze = Math.min(1, (cell.w - 22) / wide);
      ctx.translate(cx, cy + cap / 2);
      ctx.scale(squeeze, 1);
      ctx.fillText(glyph, 0, 0);
    }
    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

export function createDepartures({ canvas, root, projects, fontFamily, reducedMotion, onLayout, onReady }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 2000);
  const board = new THREE.Group();
  scene.add(board);
  const stage = root.querySelector("[data-stage]");

  /* ---------- wall and housing ---------- */
  const half = new THREE.Vector2(1, 1);
  const wallUniforms = {
    uHalf: { value: half },
    uTime: { value: 0 },
    uShade: { value: new THREE.Color("#f0b90f") },
    uLit: { value: new THREE.Color("#ffd94a") },
  };
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 400),
    new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: WALL_FRAGMENT, uniforms: wallUniforms })
  );
  wall.position.z = -1.6;
  board.add(wall);
  const caseUniforms = { uHalf: { value: half }, uTime: { value: 0 } };
  const housing = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      vertexShader: FLAT_VERTEX,
      fragmentShader: CASE_FRAGMENT,
      uniforms: caseUniforms,
      alphaToCoverage: true,
    })
  );
  housing.position.z = -0.4;
  board.add(housing);

  /* ---------- the covers, nine to a sheet ---------- */
  const TILE = { w: 768, h: 432 };
  const sheet = document.createElement("canvas");
  sheet.width = TILE.w * 3;
  sheet.height = TILE.h * 3;
  const sheetCtx = sheet.getContext("2d");
  const coverTexture = new THREE.CanvasTexture(sheet);
  coverTexture.colorSpace = THREE.SRGBColorSpace;
  coverTexture.minFilter = THREE.LinearFilter;
  coverTexture.generateMipmaps = false;
  projects.slice(0, 9).forEach((project, i) => {
    const x = (i % 3) * TILE.w;
    const y = Math.floor(i / 3) * TILE.h;
    sheetCtx.fillStyle = project.tone;
    sheetCtx.fillRect(x, y, TILE.w, TILE.h);
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      const scale = Math.max(TILE.w / image.naturalWidth, TILE.h / image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      sheetCtx.save();
      sheetCtx.beginPath();
      sheetCtx.rect(x, y, TILE.w, TILE.h);
      sheetCtx.clip();
      sheetCtx.drawImage(image, x + (TILE.w - w) / 2, y + (TILE.h - h) / 2, w, h);
      sheetCtx.restore();
      coverTexture.needsUpdate = true;
    };
    image.src = textureUrl(project.image, 828);
  });

  /* ---------- flaps ---------- */
  const glyphs = glyphAtlas(fontFamily);
  const flapGeometry = () => {
    // Three quads: 0 the top half, 1 the bottom half, 2 the falling leaf.
    const positions = [];
    const uvs = [];
    const parts = [];
    const index = [];
    [
      [0, 0, 0.5],
      [1, -0.5, 0],
      [2, 0, 0.5],
    ].forEach(([part, y0, y1], q) => {
      positions.push(-0.5, y0, 0, 0.5, y0, 0, 0.5, y1, 0, -0.5, y1, 0);
      uvs.push(0, y0 + 0.5, 1, y0 + 0.5, 1, y1 + 0.5, 0, y1 + 0.5);
      parts.push(part, part, part, part);
      index.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3);
    });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute("aPart", new THREE.Float32BufferAttribute(parts, 1));
    g.setIndex(index);
    return g;
  };

  const flapMaterial = (covers) =>
    new THREE.ShaderMaterial({
      vertexShader: FLAP_VERTEX,
      fragmentShader: FLAP_FRAGMENT,
      side: THREE.DoubleSide,
      alphaToCoverage: true,
      uniforms: {
        uAtlas: { value: covers ? coverTexture : glyphs },
        uGrid: { value: new THREE.Vector2(ATLAS.cols, ATLAS.rows) },
        uSize: { value: new THREE.Vector2(CELL.w, CELL.h) },
        uCovers: { value: covers ? 1 : 0 },
        uDrum: { value: covers ? 10 : GLYPHS.length },
        uHide: { value: covers ? BLANK_IMAGE : -10 },
        uStep: { value: 0.058 },
        uTime: { value: 0 },
        uCard: { value: new THREE.Color("#1b1c1f") },
      },
    });

  /**
   * One sheet of flaps. `state` mirrors, on the CPU, what each flap is doing,
   * so a new instruction can start from wherever the flap has got to.
   */
  const makeSheet = (covers) => {
    const material = flapMaterial(covers);
    let mesh = null;
    let state = [];
    let attrs = null;
    const queue = new Map();

    const build = (cells) => {
      if (mesh) {
        board.remove(mesh);
        mesh.geometry.dispose();
      }
      queue.clear();
      const n = cells.length;
      const geometry = flapGeometry();
      geometry.instanceCount = n;
      const attribute = (size) => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
      attrs = { cell: attribute(2), anim: attribute(4), tile: attribute(4), tint: attribute(3), seed: attribute(1) };
      const blank = covers ? BLANK_IMAGE : 0;
      state = cells.map((cell, i) => {
        attrs.cell.setXY(i, cell.x, cell.y);
        attrs.anim.setXYZW(i, blank, blank, 0, 0);
        attrs.tile.setXYZW(i, ...(cell.tile ?? [0, 0, 1, 1]));
        attrs.tint.setXYZ(i, 1, 1, 1);
        const seed = Math.random();
        attrs.seed.setX(i, seed);
        return { from: blank, to: blank, start: 0, steps: 0, seed, tint: "" };
      });
      geometry.setAttribute("aCell", attrs.cell);
      geometry.setAttribute("aAnim", attrs.anim);
      geometry.setAttribute("aTile", attrs.tile);
      geometry.setAttribute("aTint", attrs.tint);
      geometry.setAttribute("aSeed", attrs.seed);
      mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      mesh.position.z = covers ? 0.012 : 0;
      board.add(mesh);
    };

    const stepTime = (cell) => material.uniforms.uStep.value * (0.82 + 0.36 * cell.seed);
    /** The card a flap is showing at `time`. */
    const showing = (cell, time) => {
      const k = Math.floor(clamp((time - cell.start) / stepTime(cell), 0, cell.steps));
      return k >= cell.steps ? cell.to : (cell.from + k) % material.uniforms.uDrum.value;
    };
    const doneAt = (cell) => cell.start + cell.steps * stepTime(cell);

    const color = new THREE.Color();
    const begin = (i, to, tint, time, quick) => {
      const cell = state[i];
      const drum = material.uniforms.uDrum.value;
      const from = showing(cell, time);
      const natural = (((to - from) % drum) + drum) % drum;
      // A real drum turns all the way round; this one takes the short way
      // after a dozen or so cards so nobody waits on a slow letter.
      const steps = quick ? Math.min(natural, 1) : Math.min(natural, 9 + Math.floor(cell.seed * 8));
      Object.assign(cell, { from, to, start: time, steps });
      attrs.anim.setXYZW(i, from, to, time, steps);
      attrs.anim.needsUpdate = true;
      if (tint && tint !== cell.tint) {
        cell.tint = tint;
        color.set(tint);
        attrs.tint.setXYZ(i, color.r, color.g, color.b);
        attrs.tint.needsUpdate = true;
      }
    };

    return {
      build,
      get count() {
        return state.length;
      },
      /** When flap `i` will have come to rest, counting anything still queued. */
      settles(i, time) {
        const waiting = queue.get(i);
        return waiting ? waiting.at + 1.2 : Math.max(time, doneAt(state[i]));
      },
      target(i) {
        return queue.get(i)?.to ?? state[i].to;
      },
      /** Ask flap `i` to show `to`, no earlier than `at`. */
      request(i, to, tint, at, time, quick = false) {
        const cell = state[i];
        const waiting = queue.get(i);
        const heading = waiting ? waiting.to : cell.to;
        const headingTint = waiting ? waiting.tint : cell.tint;
        if (heading === to && (!tint || headingTint === tint)) return;
        if (at <= time) {
          queue.delete(i);
          begin(i, to, tint, time, quick);
        } else {
          // Hold whatever card it has reached until its turn comes.
          if (doneAt(cell) > time) begin(i, showing(cell, time), cell.tint, time, true);
          queue.set(i, { to, tint, at, quick });
        }
      },
      update(time) {
        material.uniforms.uTime.value = time;
        if (!queue.size) return;
        queue.forEach((job, i) => {
          if (job.at <= time) {
            queue.delete(i);
            begin(i, job.to, job.tint, time, job.quick);
          }
        });
      },
      dispose() {
        mesh?.geometry.dispose();
        material.dispose();
      },
    };
  };

  const letters = makeSheet(false);
  const covers = makeSheet(true);

  /* ---------- layout ---------- */
  let size = WIDE;
  let image = null; // the block of flaps that carries covers on this board
  let scale = 20; // CSS pixels per board unit
  let centre = { x: 0, y: 0 };
  let viewport = { w: 1, h: 1 };
  let shownGrid = null;

  const origin = () => ({
    x: (-(size.cols - 1) * PITCH.x) / 2,
    y: ((size.rows - 1) * PITCH.y) / 2,
  });
  const cellAt = (col, row) => {
    const o = origin();
    return { x: o.x + col * PITCH.x, y: o.y - row * PITCH.y };
  };

  const buildBoard = () => {
    const cells = [];
    for (let row = 0; row < size.rows; row += 1) {
      for (let col = 0; col < size.cols; col += 1) cells.push(cellAt(col, row));
    }
    letters.build(cells);
    covers.build([]);
    image = null;
    half.set((size.cols * PITCH.x - CELL.gapX) / 2 + PAD.x, (size.rows * PITCH.y - CELL.gapY) / 2 + PAD.y);
    housing.geometry.dispose();
    housing.geometry = new THREE.PlaneGeometry(half.x * 2 + 2, half.y * 2 + 2);
  };

  // Cut one cover across a block of flaps, keeping the picture's proportions.
  const buildCovers = (region) => {
    const blockW = region.cols * PITCH.x - CELL.gapX;
    const blockH = region.rows * PITCH.y - CELL.gapY;
    const aspect = blockW / blockH;
    const tile = TILE.w / TILE.h;
    const useU = Math.min(1, aspect / tile);
    const useV = Math.min(1, tile / aspect);
    const cells = [];
    for (let row = 0; row < region.rows; row += 1) {
      for (let col = 0; col < region.cols; col += 1) {
        const u0 = (col * PITCH.x) / blockW;
        const v1 = 1 - (row * PITCH.y) / blockH;
        const du = CELL.w / blockW;
        const dv = CELL.h / blockH;
        cells.push({
          ...cellAt(region.col + col, region.row + row),
          tile: [(1 - useU) / 2 + u0 * useU, (1 - useV) / 2 + (v1 - dv) * useV, du * useU, dv * useV],
        });
      }
    }
    covers.build(cells);
    image = { ...region };
  };

  const measure = () => {
    viewport = { w: window.innerWidth, h: window.innerHeight };
    renderer.setSize(viewport.w, viewport.h, false);
    const want = viewport.w / viewport.h < 0.85 ? TALL : WIDE;
    const changed = want !== size || !letters.count;
    if (changed) {
      size = want;
      buildBoard();
    }
    const rect = stage.getBoundingClientRect();
    scale = Math.min(rect.width / (half.x * 2), rect.height / (half.y * 2));
    centre = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const distance = viewport.h / scale / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.aspect = viewport.w / viewport.h;
    camera.position.set(-(centre.x - viewport.w / 2) / scale, (centre.y - viewport.h / 2) / scale, distance);
    camera.near = distance * 0.2;
    camera.far = distance * 3;
    camera.updateProjectionMatrix();
    if (changed) {
      shownGrid = null;
      onLayout?.(size);
    } else {
      onLayout?.(null);
    }
  };

  /* ---------- showing a screen ---------- */
  const timer = new THREE.Timer();
  let now = 0;

  const show = (grid, { ripple = true } = {}) => {
    if (grid.cols !== size.cols || grid.rows !== size.rows) return;
    const instant = reducedMotion;
    const delayOf = (col, row) => (instant || !ripple ? 0 : col * 0.016 + row * 0.05 + Math.random() * 0.06);

    // Covers first: a flap must be clear of its picture before it shows text,
    // and clear of its text before it shows a picture.
    const wantsImage = grid.image;
    const sameBlock = image && wantsImage && image.col === wantsImage.col && image.row === wantsImage.row && image.cols === wantsImage.cols && image.rows === wantsImage.rows;
    if (wantsImage && !sameBlock) buildCovers(wantsImage);

    const inBlock = (col, row) => image && col >= image.col && col < image.col + image.cols && row >= image.row && row < image.row + image.rows;
    const coverIndex = (col, row) => (row - image.row) * image.cols + (col - image.col);

    for (let row = 0; row < size.rows; row += 1) {
      for (let col = 0; col < size.cols; col += 1) {
        const i = row * size.cols + col;
        const cell = grid.cells[i];
        let at = now + delayOf(col, row);
        if (inBlock(col, row)) {
          const c = coverIndex(col, row);
          if (wantsImage) {
            // Text off, then the picture on.
            letters.request(i, 0, cell.tint, at, now);
            const clear = letters.settles(i, now);
            const wave = instant ? 0 : (col - image.col) * 0.022 + (row - image.row) * 0.03 + Math.random() * 0.05;
            covers.request(c, wantsImage.index, null, Math.max(clear, now + wave), now);
            continue;
          }
          // Picture off, then the text on.
          covers.request(c, BLANK_IMAGE, null, at, now);
          at = Math.max(at, covers.settles(c, now));
        }
        letters.request(i, cell.glyph, cell.tint, at, now, !ripple);
      }
    }
    shownGrid = grid;
  };

  /** Where a run of flaps sits on screen, in CSS pixels. */
  const rectOf = (col, row, length = 1, span = 1) => {
    const a = cellAt(col, row);
    const left = centre.x + (a.x - CELL.w / 2) * scale;
    const top = centre.y - (a.y + CELL.h / 2) * scale;
    return {
      left,
      top,
      width: (length * PITCH.x - CELL.gapX) * scale,
      height: (span * PITCH.y - CELL.gapY) * scale,
    };
  };

  /* ---------- loop ---------- */
  const pointer = new THREE.Vector2();
  const drift = new THREE.Vector2();
  const onMove = (event) => pointer.set((event.clientX / viewport.w) * 2 - 1, (event.clientY / viewport.h) * 2 - 1);
  window.addEventListener("pointermove", onMove, { passive: true });

  let running = true;
  let frame = 0;
  const render = () => {
    if (!running) return;
    frame = requestAnimationFrame(render);
    timer.update();
    now = timer.getElapsed();
    drift.lerp(pointer, 1 - Math.exp(-timer.getDelta() * 3));
    if (!reducedMotion) {
      board.rotation.y = drift.x * 0.035;
      board.rotation.x = drift.y * 0.02;
    }
    letters.update(now);
    covers.update(now);
    wallUniforms.uTime.value = now;
    caseUniforms.uTime.value = now;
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
    get size() {
      return size;
    },
    show,
    rectOf,
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
      letters.dispose();
      covers.dispose();
      [wall, housing].forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
      glyphs.dispose();
      coverTexture.dispose();
      renderer.dispose();
    },
  };
}
