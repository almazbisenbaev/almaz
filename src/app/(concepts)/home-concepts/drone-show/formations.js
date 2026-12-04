/**
 * The figures the swarm flies.
 *
 * A figure is a list of parts. A part is a set of lights (where each one
 * hangs and what colour it shows), the point the part turns about and how it
 * turns over time. Everything is measured in the show's own box: BOX.w by
 * BOX.h units, the origin in the middle, y up, z towards the audience.
 */
export const FIGURES = ["hello", "work", "stack", "reviews", "contact"];
export const BOX = { w: 12.6, h: 9.6 };

const PX = 50; // canvas pixels per unit, for the figures that are drawn and then sampled
const CENTRE = [0, 0, 0];
const WHITE = [1, 0.96, 0.88];
const ICE = [0.74, 0.91, 1];
const DEEP = [0.3, 0.55, 1];
const AMBER = [1, 0.7, 0.2];
const sway = (t) => [0, Math.sin(t * 0.45) * 0.16, 0];

const rgbOf = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(",")})`;
const hsl = (h, s, l) => {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
};

/** A brand colour as a light: as bright as it goes, and white where it was black. */
const lit = (hex) => {
  const c = rgbOf(hex);
  const top = Math.max(...c);
  return top < 0.3 ? [0.86, 0.88, 0.96] : c.map((v) => v / top);
};

/** A project's own colour, deepened until it reads against the night. */
const SPARE_HUES = [48, 36, 330, 265, 140, 52, 355, 95, 310];
const vivid = (hex, index) => {
  const [r, g, b] = rgbOf(hex);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let hue = SPARE_HUES[index % SPARE_HUES.length];
  if (d >= 0.07) {
    hue = (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    if (hue < 0) hue += 360;
  }
  return hsl(hue, 0.95, 0.67);
};

/* ---------- drawing, then sampling ---------- */
const toPx = (x, y) => [(x + BOX.w / 2) * PX, (BOX.h / 2 - y) * PX];
let scratch = null;
const pen = () => {
  if (!scratch) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(BOX.w * PX);
    canvas.height = Math.round(BOX.h * PX);
    scratch = canvas.getContext("2d", { willReadFrequently: true });
  }
  return scratch;
};

const PITCH = 1.24; // a line of capitals to the next, in cap heights
/** The largest type that sets `lines` inside `area`; returns its size and cap height. */
function fit(ctx, lines, area, font) {
  ctx.font = `800 100px ${font}`;
  const cap = ctx.measureText("H").actualBoundingBoxAscent / 100;
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width)) / 100;
  const tall = cap * (1 + (lines.length - 1) * PITCH);
  return { size: Math.min((area.w * PX) / widest, (area.h * PX) / tall), cap };
}
function write(ctx, lines, area, font, colour) {
  const { size, cap } = fit(ctx, lines, area, font);
  const [cx, cy] = toPx(area.x, area.y);
  const tall = size * cap * (1 + (lines.length - 1) * PITCH);
  ctx.font = `800 ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = colour;
  lines.forEach((line, i) => ctx.fillText(line, cx, cy - tall / 2 + size * cap * (1 + i * PITCH)));
}
/** Every way to break a few words into lines; the one that sets largest wins. */
function breakLines(ctx, text, area, font) {
  const words = text.toUpperCase().split(/\s+/);
  let best = [words.join(" ")];
  let bestSize = 0;
  for (let mask = 0; mask < 1 << (words.length - 1); mask += 1) {
    const lines = [words[0]];
    for (let i = 1; i < words.length; i += 1) {
      if (mask & (1 << (i - 1))) lines.push(words[i]);
      else lines[lines.length - 1] += ` ${words[i]}`;
    }
    const { size } = fit(ctx, lines, area, font);
    if (lines.length <= 3 && size > bestSize) {
      best = lines;
      bestSize = size;
    }
  }
  return best;
}

/** Draw with the 2D canvas, then hang a light on every lit spot of a staggered grid. */
function sample(draw, budget) {
  const ctx = pen();
  const { width: W, height: H } = ctx.canvas;
  ctx.clearRect(0, 0, W, H);
  draw(ctx);
  const data = ctx.getImageData(0, 0, W, H).data;
  let step = 6.4; // the closest two lights may hang
  let points = [];
  for (let tries = 0; tries < 30; tries += 1) {
    points = [];
    const rowH = step * 0.866;
    let row = 0;
    for (let y = rowH / 2; y < H; y += rowH, row += 1) {
      for (let x = (row & 1 ? step : step / 2) * 0.99; x < W; x += step) {
        const i = (Math.min(H - 1, Math.round(y)) * W + Math.min(W - 1, Math.round(x))) * 4;
        if (data[i + 3] > 120) points.push([x / PX - BOX.w / 2, BOX.h / 2 - y / PX, 0, data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]);
      }
    }
    if (points.length <= budget) break;
    // Too many for the swarm: spread them a little wider and look again.
    step *= Math.max(1.012, Math.sqrt(points.length / budget));
  }
  return points;
}

/* ---------- figures built point by point ---------- */
/** Lights along a straight run, the far end left for the next run to place. */
function run(out, a, b, step, colourA, colourB = colourA) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const count = Math.max(1, Math.round(length / step));
  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    out.push([
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
      colourA[0] + (colourB[0] - colourA[0]) * t,
      colourA[1] + (colourB[1] - colourA[1]) * t,
      colourA[2] + (colourB[2] - colourA[2]) * t,
    ]);
  }
}

/** A brilliant-cut stone as a wire frame, standing on `at`. */
function gem(step, at) {
  const SIDES = 8;
  const ring = (radius, y, turn) =>
    Array.from({ length: SIDES }, (_, i) => {
      const a = ((i + turn) / SIDES) * Math.PI * 2;
      return [at[0] + Math.cos(a) * radius, at[1] + y, at[2] + Math.sin(a) * radius];
    });
  const table = ring(1.25, 1.5, 0);
  const girdle = ring(2.35, 0.72, 0.5);
  const culet = [at[0], at[1] - 1.95, at[2]];
  const out = [];
  for (let i = 0; i < SIDES; i += 1) {
    const j = (i + 1) % SIDES;
    run(out, table[i], table[j], step, [1, 1, 1]);
    run(out, girdle[i], girdle[j], step, ICE);
    run(out, table[i], girdle[i], step, [1, 1, 1], ICE);
    run(out, table[j], girdle[i], step, [1, 1, 1], ICE);
    run(out, girdle[i], culet, step, ICE, DEEP);
  }
  out.push([...culet, ...DEEP]);
  return out;
}

const FIGURE = {
  hello({ budget, font }) {
    const pivot = [0, 2.25, 0];
    const stone = gem(Math.max(0.15, 80 / (budget * 0.27)), pivot);
    const name = sample((ctx) => write(ctx, ["ALMAZ"], { x: 0, y: -2.85, w: 11.7, h: 2.9 }, font, css(WHITE)), budget - stone.length);
    return [
      { key: "gem", points: stone, pivot, turn: (t) => [0.4, t * 0.42, 0] },
      { key: "almaz", points: name, pivot: CENTRE, turn: sway },
    ];
  },

  // A browser window drawn in lights, the picked project's name inside it.
  work({ budget, font, projects, project }) {
    const tone = vivid(projects[project].tone, project);
    const line = [0.56, 0.64, 0.86];
    const step = budget > 1600 ? 0.17 : 0.21;
    const L = -6;
    const R = 6;
    const T = 4.55;
    const B = -3.55;
    const c = 0.6; // the corners are cut, not rounded
    const frame = [];
    [
      [[L + c, T, 0], [R - c, T, 0]],
      [[R - c, T, 0], [R, T - c, 0]],
      [[R, T - c, 0], [R, B + c, 0]],
      [[R, B + c, 0], [R - c, B, 0]],
      [[R - c, B, 0], [L + c, B, 0]],
      [[L + c, B, 0], [L, B + c, 0]],
      [[L, B + c, 0], [L, T - c, 0]],
      [[L, T - c, 0], [L + c, T, 0]],
      [[L + step, 3.45, 0], [R, 3.45, 0]],
    ].forEach(([a, b]) => run(frame, a, b, step, line));
    [[1, 0.42, 0.36], [1, 0.79, 0.29], [0.35, 0.86, 0.5]].forEach((colour, i) => frame.push([L + 0.85 + i * 0.5, 4.0, 0, ...colour]));

    const pager = projects.map((_, i) => [(i - (projects.length - 1) / 2) * 0.62, -4.42, 0, ...(i === project ? tone : [0.3, 0.34, 0.48])]);
    const area = { x: 0, y: -0.05, w: 10.2, h: 5.3 };
    const lines = breakLines(pen(), projects[project].name, area, font);
    const name = sample((ctx) => write(ctx, lines, area, font, css(tone)), budget - frame.length - pager.length);
    return [
      { key: "frame", points: frame, pivot: CENTRE, turn: sway },
      { key: "pager", points: pager, pivot: CENTRE, turn: sway },
      { key: `name-${project}`, points: name, pivot: CENTRE, turn: sway },
    ];
  },

  // The tools as a tower of plates, one colour each, turning.
  stack({ budget, stack }) {
    const each = Math.floor((budget * 0.95) / stack.length);
    const edge = Math.max(8, Math.min(22, Math.floor((each * 0.74) / 4)));
    const fill = Math.max(2, Math.floor(Math.sqrt(each - edge * 4)));
    const side = 5.4;
    const half = side / 2;
    const points = [];
    stack.forEach((tool, i) => {
      const y = ((stack.length - 1) / 2 - i) * 0.6;
      const c = lit(tool.color);
      const dim = c.map((v) => v * 0.55);
      for (let e = 0; e < edge; e += 1) {
        const u = -half + (e / edge) * side;
        points.push([u, y, -half, ...c], [half, y, u, ...c], [-u, y, half, ...c], [-half, y, -u, ...c]);
      }
      for (let a = 1; a <= fill; a += 1) {
        for (let b = 1; b <= fill; b += 1) points.push([-half + (a / (fill + 1)) * side, y, -half + (b / (fill + 1)) * side, ...dim]);
      }
    });
    return [{ key: "stack", points, pivot: CENTRE, turn: (t) => [0.44, t * 0.28 + 0.62, 0] }];
  },

  reviews({ budget, font }) {
    const points = sample((ctx) => {
      write(ctx, ["5.0"], { x: 0, y: 1.45, w: 9.4, h: 4.5 }, font, css(WHITE));
      ctx.fillStyle = css(AMBER);
      for (let i = 0; i < 5; i += 1) {
        const [cx, cy] = toPx((i - 2) * 2.25, -3.05);
        ctx.beginPath();
        for (let k = 0; k < 10; k += 1) {
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          const r = (k % 2 ? 0.45 : 1) * 0.98 * PX;
          ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      }
    }, budget);
    return [{ key: "reviews", points, pivot: CENTRE, turn: sway }];
  },

  // A paper plane, climbing, with the way it came behind it.
  contact({ budget }) {
    const pivot = [1.9, 0.8, 0];
    const rows = budget > 1600 ? 19 : 15;
    const nose = [3.7, 0, 0];
    const tail = [-2.8, 0.22, 0];
    const keel = [-2.6, -1.2, 0];
    const wing = [0.82, 0.94, 1];
    const seen = new Set();
    const points = [];
    [
      [nose, [-3.0, 0.5, -2.7], tail, wing],
      [nose, [-3.0, 0.5, 2.7], tail, wing],
      [nose, tail, keel, DEEP],
    ].forEach(([a, b, c, colour]) => {
      for (let i = 0; i <= rows; i += 1) {
        for (let j = 0; j <= rows - i; j += 1) {
          const u = i / rows;
          const v = j / rows;
          const p = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v);
          const id = p.map((n) => n.toFixed(2)).join();
          if (seen.has(id)) continue;
          seen.add(id);
          // The edges of each sheet are brighter than its middle.
          const rim = i === 0 || j === 0 || i + j === rows ? 1 : 0.6;
          points.push([p[0] + pivot[0], p[1] + pivot[1], p[2] + pivot[2], colour[0] * rim, colour[1] * rim, colour[2] * rim]);
        }
      }
    });
    for (let k = 1; k <= 12; k += 1) {
      const fade = 1 - k / 15;
      points.push([pivot[0] - 3.3 - k * 0.42, pivot[1] + 0.15 - k * k * 0.011 + Math.sin(k * 0.8) * 0.2, 0, AMBER[0] * fade, AMBER[1] * fade, AMBER[2] * fade]);
    }
    return [
      {
        key: "plane",
        points,
        pivot,
        turn: (t) => [0.52 + Math.sin(t * 0.9) * 0.06, -0.45 + Math.sin(t * 0.6) * 0.1, 0.3 + Math.sin(t * 0.7) * 0.05],
      },
    ];
  },
};

/**
 * @param {string} id   Which figure.
 * @param {object} env  `{ budget, font, projects, project, stack }`; `budget` is how many drones may fly.
 */
export function buildFigure(id, env) {
  return FIGURE[id](env);
}
